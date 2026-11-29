package handlers

import (
	"errors"
	"net/http"
	"strconv"
	"time"

	"sweetshop/internal/database"
	"sweetshop/internal/dto"
	"sweetshop/internal/models"
	"sweetshop/internal/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// AdminGetUsersHandler handles GET /api/admin/users.
func AdminGetUsersHandler(c *gin.Context) {
	var users []models.User
	if err := database.DB.Order("id asc").Find(&users).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось загрузить пользователей"})
		return
	}

	safeUsers := make([]dto.UserResponse, len(users))
	for i, u := range users {
		safeUsers[i] = utils.ToUserResponse(u)
	}
	c.JSON(http.StatusOK, safeUsers)
}

// AdminUpdateRoleHandler handles PUT /api/admin/users/:id/role.
func AdminUpdateRoleHandler(c *gin.Context) {
	adminID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	targetID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || targetID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный идентификатор пользователя"})
		return
	}

	var req dto.UpdateRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Ошибка данных"})
		return
	}
	if req.Role != "user" && req.Role != "seller" && req.Role != "admin" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Недопустимая роль"})
		return
	}
	if uint(targetID) == adminID && req.Role != "admin" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Нельзя понизить роль собственного аккаунта админа"})
		return
	}

	res := database.DB.Model(&models.User{}).Where("id = ?", targetID).Update("role", req.Role)
	if res.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось обновить роль"})
		return
	}
	if res.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Роль обновлена"})
}

// AdminDeleteUserHandler handles DELETE /api/admin/users/:id.
func AdminDeleteUserHandler(c *gin.Context) {
	adminID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	targetID, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || targetID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный идентификатор пользователя"})
		return
	}

	var targetUser models.User
	if err := database.DB.First(&targetUser, targetID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка поиска пользователя"})
		return
	}
	if targetUser.ID == adminID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Нельзя удалить свой собственный аккаунт админа"})
		return
	}

	if err := database.DB.Delete(&targetUser).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось удалить пользователя"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Пользователь удалён"})
}

// AdminGetAllPurchasesHandler handles GET /api/admin/purchases.
func AdminGetAllPurchasesHandler(c *gin.Context) {
	var purchases []models.Purchase
	query := database.DB.Preload("User")

	if dateStr := c.Query("date"); dateStr != "" {
		dayStart, err := time.ParseInLocation("2006-01-02", dateStr, time.Local)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Неверный формат даты (ожидается YYYY-MM-DD)"})
			return
		}
		dayEnd := dayStart.AddDate(0, 0, 1)
		query = query.Where("purchase_date >= ? AND purchase_date < ?", dayStart, dayEnd)
	}

	if err := query.Order("id desc").Find(&purchases).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось загрузить заказы"})
		return
	}

	resp := make([]dto.AdminPurchaseResponse, len(purchases))
	for i, p := range purchases {
		var buyer *dto.PurchaseUserSummary
		if p.User.ID != 0 {
			buyer = &dto.PurchaseUserSummary{
				ID:    p.User.ID,
				Login: p.User.Login,
				Fio:   p.User.Fio,
				Tel:   p.User.Tel,
			}
		}
		resp[i] = dto.AdminPurchaseResponse{
			ID:           p.ID,
			UserID:       p.UserID,
			User:         buyer,
			ProductTitle: p.ProductTitle,
			Quantity:     p.Quantity,
			Price:        p.Price,
			PurchaseDate: p.PurchaseDate,
		}
	}
	c.JSON(http.StatusOK, resp)
}
