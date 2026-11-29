package middleware

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"net/http"
	"strings"

	"sweetshop/internal/config"

	"github.com/gin-gonic/gin"
)

const (
	CSRFCookieName = "csrf_token"
	CSRFHeaderName = "X-CSRF-Token"
)

// GenerateCSRFToken creates a cryptographically random 32-byte hex CSRF token.
func GenerateCSRFToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

// EnsureCSRFCookie ensures a readable SameSite=Lax csrf_token cookie is present on the response.
func EnsureCSRFCookie(c *gin.Context, cfg *config.Config) string {
	if existing, err := c.Cookie(CSRFCookieName); err == nil && len(existing) >= 32 {
		return existing
	}

	token, err := GenerateCSRFToken()
	if err != nil {
		return ""
	}
	SetCSRFCookie(c, cfg, token)
	return token
}

// SetCSRFCookie writes the csrf_token cookie (readable by same-origin JS for Double-Submit CSRF).
func SetCSRFCookie(c *gin.Context, cfg *config.Config, token string) {
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(CSRFCookieName, token, 72*3600, "/", "", cfg.CookieSecure, false)
}

// CSRF enforces Double-Submit Cookie verification on mutating requests.
// Pure Bearer-token API clients without cookies are permitted without a CSRF header.
func CSRF() gin.HandlerFunc {
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}

		_, hasAuthCookie := c.Cookie(AuthCookieName)
		authHeader := c.GetHeader("Authorization")
		isBearerOnly := strings.HasPrefix(authHeader, "Bearer ") && hasAuthCookie != nil
		if isBearerOnly {
			c.Next()
			return
		}

		cookieToken, err := c.Cookie(CSRFCookieName)
		headerToken := c.GetHeader(CSRFHeaderName)
		if err != nil || len(cookieToken) < 32 || len(headerToken) < 32 {
			c.JSON(http.StatusForbidden, gin.H{"error": "Отсутствует или недействителен CSRF-токен"})
			c.Abort()
			return
		}

		if subtle.ConstantTimeCompare([]byte(cookieToken), []byte(headerToken)) != 1 {
			c.JSON(http.StatusForbidden, gin.H{"error": "CSRF-токен не совпадает"})
			c.Abort()
			return
		}

		c.Next()
	}
}
