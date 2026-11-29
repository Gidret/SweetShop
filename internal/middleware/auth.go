package middleware

import (
	"errors"
	"net/http"
	"strings"

	"sweetshop/internal/config"
	"sweetshop/internal/database"
	"sweetshop/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

const AuthCookieName = "auth_token"

// AuthClaims holds validated identity fields extracted from a JWT and verified against DB.
type AuthClaims struct {
	UserID uint
	Role   string
}

// ExtractToken reads the JWT from the HttpOnly cookie first, falling back to Authorization Bearer.
func ExtractToken(c *gin.Context) (string, bool) {
	if cookieToken, err := c.Cookie(AuthCookieName); err == nil && cookieToken != "" {
		return cookieToken, true
	}
	authHeader := c.GetHeader("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		tokenStr := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		if tokenStr != "" {
			return tokenStr, false
		}
	}
	return "", false
}

// ValidateToken verifies signature, algorithm (HS256 only), claims, and live DB user state.
func ValidateToken(cfg *config.Config, tokenStr string) (*AuthClaims, error) {
	token, err := jwt.Parse(
		tokenStr,
		func(t *jwt.Token) (interface{}, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, errors.New("unexpected signing method")
			}
			return cfg.JWTSecret, nil
		},
		jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
	)
	if err != nil || !token.Valid {
		return nil, errors.New("invalid token")
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		return nil, errors.New("invalid claims")
	}

	userIDFloat, ok := claims["user_id"].(float64)
	if !ok || userIDFloat <= 0 {
		return nil, errors.New("invalid user_id claim")
	}
	userID := uint(userIDFloat)

	role, ok := claims["role"].(string)
	if !ok || (role != "user" && role != "seller" && role != "admin") {
		return nil, errors.New("invalid role claim")
	}

	// Verify user still exists and use live role from database to prevent stale privilege tokens.
	if database.DB != nil {
		var user models.User
		if err := database.DB.Select("id", "role").First(&user, userID).Error; err != nil {
			return nil, errors.New("user not found")
		}
		role = user.Role
	}

	return &AuthClaims{
		UserID: userID,
		Role:   role,
	}, nil
}

// Auth validates the user's JWT (from HttpOnly cookie or Bearer header) and enforces allowedRoles.
func Auth(cfg *config.Config, allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		tokenStr, _ := ExtractToken(c)
		if tokenStr == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Требуется авторизация"})
			c.Abort()
			return
		}

		claims, err := ValidateToken(cfg, tokenStr)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Недействительный токен"})
			c.Abort()
			return
		}

		if len(allowedRoles) > 0 {
			allowed := false
			for _, r := range allowedRoles {
				if r == claims.Role {
					allowed = true
					break
				}
			}
			if !allowed {
				c.JSON(http.StatusForbidden, gin.H{"error": "Доступ запрещён для вашей роли"})
				c.Abort()
				return
			}
		}

		c.Set("userID", claims.UserID)
		c.Set("role", claims.Role)
		c.Next()
	}
}
