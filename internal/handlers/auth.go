package handlers

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"sweetshop/internal/config"
	"sweetshop/internal/database"
	"sweetshop/internal/dto"
	"sweetshop/internal/middleware"
	"sweetshop/internal/models"
	"sweetshop/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

const authTokenTTL = 72 * time.Hour

func generateToken(cfg *config.Config, user models.User) (string, error) {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": user.ID,
		"role":    user.Role,
		"exp":     time.Now().Add(authTokenTTL).Unix(),
	})
	tokenStr, err := token.SignedString(cfg.JWTSecret)
	if err != nil {
		return "", fmt.Errorf("failed to sign token: %w", err)
	}
	return tokenStr, nil
}

func setAuthCookies(c *gin.Context, cfg *config.Config, jwtToken string) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.AuthCookieName, jwtToken, int(authTokenTTL.Seconds()), "/", "", cfg.CookieSecure, true)

	if csrfToken, err := middleware.GenerateCSRFToken(); err == nil {
		middleware.SetCSRFCookie(c, cfg, csrfToken)
	}
}

func clearAuthCookies(c *gin.Context, cfg *config.Config) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.AuthCookieName, "", -1, "/", "", cfg.CookieSecure, true)
	c.SetCookie(middleware.CSRFCookieName, "", -1, "/", "", cfg.CookieSecure, false)
}

// CSRFTokenHandler handles GET /api/csrf-token and ensures a CSRF cookie is issued.
func CSRFTokenHandler(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		token := middleware.EnsureCSRFCookie(c, cfg)
		c.JSON(http.StatusOK, gin.H{"csrf_token": token})
	}
}

// SessionHandler handles GET /api/auth/session, returning current user state and ensuring CSRF cookie.
func SessionHandler(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		middleware.EnsureCSRFCookie(c, cfg)

		tokenStr, _ := middleware.ExtractToken(c)
		if tokenStr == "" {
			c.JSON(http.StatusOK, gin.H{"authenticated": false, "user": nil})
			return
		}

		claims, err := middleware.ValidateToken(cfg, tokenStr)
		if err != nil {
			c.JSON(http.StatusOK, gin.H{"authenticated": false, "user": nil})
			return
		}

		var user models.User
		if err := database.DB.First(&user, claims.UserID).Error; err != nil {
			c.JSON(http.StatusOK, gin.H{"authenticated": false, "user": nil})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"authenticated": true,
			"user":          utils.ToUserResponse(user),
		})
	}
}

// LogoutHandler handles POST /api/logout and clears HttpOnly auth cookies.
func LogoutHandler(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		clearAuthCookies(c, cfg)
		c.JSON(http.StatusOK, gin.H{"message": "Вы вышли из аккаунта"})
	}
}

// RegisterHandler handles POST /api/register.
func RegisterHandler(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req dto.RegisterRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Заполните все поля корректно"})
			return
		}

		req.Login = strings.TrimSpace(req.Login)
		req.Fio = strings.TrimSpace(req.Fio)
		req.Tel = strings.TrimSpace(req.Tel)
		req.Email = strings.TrimSpace(req.Email)

		if len(req.Login) == 0 || len(req.Login) > 50 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Логин должен быть от 1 до 50 символов"})
			return
		}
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
		if err := utils.ValidatePassword(req.Password); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}

		role := "user"
		if req.Role == "seller" {
			role = "seller"
		}

		hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), 12)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка сервера"})
			return
		}

		user := models.User{
			Login:    req.Login,
			Fio:      req.Fio,
			Tel:      req.Tel,
			Email:    req.Email,
			Password: string(hash),
			Role:     role,
		}

		if err := database.DB.Create(&user).Error; err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Такой логин или email уже занят"})
			return
		}

		tokenStr, err := generateToken(cfg, user)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка генерации токена"})
			return
		}

		setAuthCookies(c, cfg, tokenStr)
		c.JSON(http.StatusCreated, gin.H{"user": utils.ToUserResponse(user)})
	}
}

// LoginHandler handles POST /api/login.
func LoginHandler(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req dto.LoginRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Введите логин и пароль"})
			return
		}

		req.Login = strings.TrimSpace(req.Login)
		if len(req.Login) == 0 || len(req.Login) > 250 || len([]byte(req.Password)) > 72 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Некорректный логин или пароль"})
			return
		}

		var user models.User
		if err := database.DB.Where("login = ? OR email = ?", req.Login, req.Login).First(&user).Error; err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный логин или пароль"})
			return
		}

		if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный логин или пароль"})
			return
		}

		tokenStr, err := generateToken(cfg, user)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Ошибка генерации токена"})
			return
		}

		setAuthCookies(c, cfg, tokenStr)
		c.JSON(http.StatusOK, gin.H{"user": utils.ToUserResponse(user)})
	}
}
