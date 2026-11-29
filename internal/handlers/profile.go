package handlers

import (
	"errors"
	"net/http"
	"strings"

	"sweetshop/internal/database"
	"sweetshop/internal/dto"
	"sweetshop/internal/models"
	"sweetshop/internal/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// GetProfileHandler handles GET /api/profile.
func GetProfileHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	var user models.User
	if err := database.DB.First(&user, userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка загрузки профиля"})
		return
	}
	c.JSON(http.StatusOK, utils.ToUserResponse(user))
}

// UpdateProfileHandler handles PUT /api/profile.
func UpdateProfileHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	var req dto.UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверные данные"})
		return
	}

	req.Fio = strings.TrimSpace(req.Fio)
	req.Tel = strings.TrimSpace(req.Tel)
	req.Email = strings.TrimSpace(req.Email)

	if len(req.Fio) == 0 || len(req.Fio) > 200 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ФИО должно быть от 1 до 200 символов"})
		return
	}
	if !utils.ValidateEmail(req.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Укажите корректный email"})
		return
	}
	if len(req.Tel) == 0 || len(req.Tel) > 20 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Телефон должен быть от 1 до 20 символов"})
		return
	}

	var user models.User
	if err := database.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Пользователь не найден"})
		return
	}

	user.Fio = req.Fio
	user.Tel = req.Tel
	user.Email = req.Email
	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Не удалось обновить профиль (возможно, email уже используется)"})
		return
	}

	c.JSON(http.StatusOK, utils.ToUserResponse(user))
}
