package utils

import (
	"net/http"

	"sweetshop/internal/dto"
	"sweetshop/internal/models"

	"github.com/gin-gonic/gin"
)

// ToUserResponse maps a User model into a safe API response DTO.
func ToUserResponse(u models.User) dto.UserResponse {
	return dto.UserResponse{
		ID:    u.ID,
		Login: u.Login,
		Fio:   u.Fio,
		Tel:   u.Tel,
		Email: u.Email,
		Role:  u.Role,
	}
}

// GetAuthContext extracts the authenticated user's ID and role without panicking.
// Returns false and writes 401 JSON if auth context is absent or invalid.
func GetAuthContext(c *gin.Context) (uint, string, bool) {
	rawID, hasID := c.Get("userID")
	rawRole, hasRole := c.Get("role")
	if !hasID || !hasRole {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Требуется авторизация"})
		return 0, "", false
	}

	userID, okID := rawID.(uint)
	role, okRole := rawRole.(string)
	if !okID || !okRole || userID == 0 {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Недействительная сессия"})
		return 0, "", false
	}

	return userID, role, true
}
