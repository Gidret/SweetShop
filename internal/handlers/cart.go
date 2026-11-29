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

// GetCartHandler handles GET /api/cart.
func GetCartHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	var items []models.CartItem
	if err := database.DB.Preload("Product").Where("user_id = ?", userID).Find(&items).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось загрузить корзину"})
		return
	}
	c.JSON(http.StatusOK, items)
}

// AddToCartHandler handles POST /api/cart.
func AddToCartHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	var body dto.AddToCartRequest
	if err := c.ShouldBindJSON(&body); err != nil || body.ProductID == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный идентификатор товара"})
		return
	}

	qty := body.Quantity
	if qty == 0 {
		qty = 1
	}
	if qty < 1 || qty > 20 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Количество должно быть от 1 до 20"})
		return
	}

	var product models.Product
	if err := database.DB.First(&product, body.ProductID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Товар не найден"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка проверки товара"})
		return
	}

	var item models.CartItem
	err := database.DB.Where("user_id = ? AND product_id = ?", userID, body.ProductID).First(&item).Error
	if err == nil {
		item.Quantity += qty
		if err := database.DB.Save(&item).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось обновить корзину"})
			return
		}
	} else if errors.Is(err, gorm.ErrRecordNotFound) {
		item = models.CartItem{UserID: userID, ProductID: body.ProductID, Quantity: qty}
		if err := database.DB.Create(&item).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось добавить товар в корзину"})
			return
		}
	} else {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка работы с корзиной"})
		return
	}

	item.Product = product
	c.JSON(http.StatusOK, item)
}

// RemoveFromCartHandler handles DELETE /api/cart/:id.
func RemoveFromCartHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный идентификатор позиции"})
		return
	}

	res := database.DB.Where("id = ? AND user_id = ?", id, userID).Delete(&models.CartItem{})
	if res.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось удалить позицию"})
		return
	}
	if res.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Позиция в корзине не найдена"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Удалено"})
}

// CheckoutHandler handles POST /api/checkout inside a DB transaction.
func CheckoutHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		var items []models.CartItem
		if err := tx.Preload("Product").Where("user_id = ?", userID).Find(&items).Error; err != nil {
			return err
		}
		if len(items) == 0 {
			return errEmptyCart
		}

		for _, item := range items {
			if item.Product.ID == 0 || item.Quantity <= 0 {
				continue
			}
			purchase := models.Purchase{
				UserID:       userID,
				ProductTitle: item.Product.Title,
				Quantity:     item.Quantity,
				Price:        item.Product.Price * float64(item.Quantity),
			}
			if err := tx.Create(&purchase).Error; err != nil {
				return err
			}
		}

		return tx.Where("user_id = ?", userID).Delete(&models.CartItem{}).Error
	})

	if errors.Is(err, errEmptyCart) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Корзина пуста"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка оформления заказа"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Заказ успешно оформлен!"})
}

var errEmptyCart = errors.New("empty cart")

// GetPurchasesHandler handles GET /api/purchases.
func GetPurchasesHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	var purchases []models.Purchase
	query := database.DB.Where("user_id = ?", userID)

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
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось загрузить историю покупок"})
		return
	}
	c.JSON(http.StatusOK, purchases)
}
