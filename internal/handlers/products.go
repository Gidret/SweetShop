package handlers

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"sweetshop/internal/config"
	"sweetshop/internal/database"
	"sweetshop/internal/dto"
	"sweetshop/internal/models"
	"sweetshop/internal/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const (
	maxUploadSize     = 50 << 20 // 50 MiB
	maxUploadBodySize = maxUploadSize + (1 << 20)
)

// UploadModelHandler handles POST /api/upload with size, extension, and magic-byte/JSON checks.
func UploadModelHandler(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxUploadBodySize)

		fileHeader, err := c.FormFile("model")
		if err != nil {
			var maxBytesErr *http.MaxBytesError
			if errors.As(err, &maxBytesErr) {
				c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "Файл слишком большой (макс. 50 МБ)"})
				return
			}
			c.JSON(http.StatusBadRequest, gin.H{"error": "Файл не выбран"})
			return
		}

		if fileHeader.Size <= 0 || fileHeader.Size > maxUploadSize {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "Недопустимый размер файла (макс. 50 МБ)"})
			return
		}

		ext := strings.ToLower(filepath.Ext(fileHeader.Filename))
		if ext != ".glb" && ext != ".gltf" {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Разрешены только 3D-модели .glb или .gltf"})
			return
		}

		src, err := fileHeader.Open()
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Не удалось прочитать загруженный файл"})
			return
		}
		defer src.Close()

		data, err := io.ReadAll(io.LimitReader(src, maxUploadSize+1))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Ошибка чтения файла"})
			return
		}
		if int64(len(data)) > maxUploadSize {
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{"error": "Файл слишком большой (макс. 50 МБ)"})
			return
		}

		if err := utils.ValidateModelFileContent(ext, data); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		if err := os.MkdirAll(cfg.UploadDir, 0750); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось подготовить директорию загрузок"})
			return
		}

		filename := fmt.Sprintf("cake_%d%s", time.Now().UnixNano(), ext)
		savePath := filepath.Join(cfg.UploadDir, filename)

		if err := os.WriteFile(savePath, data, 0640); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось сохранить файл"})
			return
		}

		c.JSON(http.StatusOK, gin.H{"url": "/uploads/" + filename})
	}
}

// GetProductsHandler handles GET /api/products.
func GetProductsHandler(c *gin.Context) {
	var products []models.Product
	query := database.DB.Model(&models.Product{})

	if cat := strings.TrimSpace(c.Query("category")); cat != "" && cat != "all" {
		if !utils.ValidateCategory(cat) {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректная категория"})
			return
		}
		query = query.Where("category = ?", cat)
	}
	if search := strings.TrimSpace(c.Query("search")); search != "" {
		likePattern := "%" + utils.EscapeLike(search) + "%"
		query = query.Where("title LIKE ? ESCAPE '!' OR description LIKE ? ESCAPE '!'", likePattern, likePattern)
	}
	if c.Query("discount") == "true" {
		query = query.Where("old_price > price")
	}

	if err := query.Order("id asc").Find(&products).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось загрузить каталог"})
		return
	}
	c.JSON(http.StatusOK, products)
}

// GetProductByIDHandler handles GET /api/products/:id.
func GetProductByIDHandler(c *gin.Context) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный идентификатор товара"})
		return
	}

	var product models.Product
	if err := database.DB.First(&product, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Товар не найден"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка загрузки товара"})
		return
	}
	c.JSON(http.StatusOK, product)
}

// CreateProductHandler handles POST /api/products.
func CreateProductHandler(c *gin.Context) {
	userID, _, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	var req dto.CreateProductRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Неверный формат данных"})
		return
	}

	category := strings.TrimSpace(req.Category)
	if category == "" {
		category = "cakes"
	}
	if !utils.ValidateCategory(category) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Недопустимая категория товара"})
		return
	}

	title := strings.TrimSpace(req.Title)
	description := strings.TrimSpace(req.Description)
	imageURL := strings.TrimSpace(req.ImageURL)
	model3DURL := strings.TrimSpace(req.Model3DURL)

	if len(title) == 0 || len(title) > 250 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Название должно быть от 1 до 250 символов"})
		return
	}
	if len(description) == 0 || len(description) > 5000 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Описание должно быть от 1 до 5000 символов"})
		return
	}
	if req.Price <= 0 || req.Price > 1000000 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректная цена"})
		return
	}
	if req.OldPrice < 0 || req.OldPrice > 1000000 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректная старая цена"})
		return
	}
	if req.WeightGrams <= 0 || req.WeightGrams > 100000 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный вес в граммах"})
		return
	}
	if !utils.ValidateSafeURL(imageURL, true) || len(imageURL) > 500 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректная ссылка на изображение"})
		return
	}
	if model3DURL != "" && (!strings.HasPrefix(model3DURL, "/uploads/") || strings.Contains(model3DURL, "..") || len(model3DURL) > 250) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный путь к 3D-модели"})
		return
	}

	product := models.Product{
		UserID:      userID,
		Category:    category,
		Title:       title,
		Description: description,
		Price:       req.Price,
		OldPrice:    req.OldPrice,
		WeightGrams: req.WeightGrams,
		ImageURL:    imageURL,
		Model3DURL:  model3DURL,
	}

	if err := database.DB.Create(&product).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось создать товар"})
		return
	}
	c.JSON(http.StatusCreated, product)
}

// DeleteProductHandler handles DELETE /api/products/:id.
func DeleteProductHandler(c *gin.Context) {
	userID, role, ok := utils.GetAuthContext(c)
	if !ok {
		return
	}

	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный идентификатор товара"})
		return
	}

	var product models.Product
	if err := database.DB.First(&product, id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Товар не найден"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка поиска товара"})
		return
	}

	if role != "admin" && product.UserID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Вы можете удалять только свои десерты"})
		return
	}

	if err := database.DB.Delete(&product).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Не удалось удалить товар"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Десерт удалён"})
}
