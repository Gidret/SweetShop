package middleware

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"sweetshop/internal/config"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func init() {
	gin.SetMode(gin.TestMode)
}

func TestSecurityHeadersMiddleware(t *testing.T) {
	cfg := &config.Config{IsProduction: true}
	r := gin.New()
	r.Use(SecurityHeaders(cfg))
	r.GET("/ping", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/ping", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", w.Code)
	}
	if got := w.Header().Get("X-Frame-Options"); got != "DENY" {
		t.Errorf("X-Frame-Options = %q, want DENY", got)
	}
	if got := w.Header().Get("X-Content-Type-Options"); got != "nosniff" {
		t.Errorf("X-Content-Type-Options = %q, want nosniff", got)
	}
	if got := w.Header().Get("Strict-Transport-Security"); got == "" {
		t.Error("expected Strict-Transport-Security header in production")
	}
	csp := w.Header().Get("Content-Security-Policy")
	if strings.Contains(csp, "unsafe-eval") {
		t.Errorf("CSP must not contain unsafe-eval: %s", csp)
	}
	if !strings.Contains(csp, "script-src 'self'") {
		t.Errorf("CSP must restrict script-src to 'self': %s", csp)
	}
}

func TestCSRFMiddleware(t *testing.T) {
	r := gin.New()
	r.Use(CSRF())
	r.POST("/mutate", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	// Missing CSRF token should be rejected with 403
	req1 := httptest.NewRequest(http.MethodPost, "/mutate", nil)
	req1.AddCookie(&http.Cookie{Name: AuthCookieName, Value: "some.jwt.token"})
	w1 := httptest.NewRecorder()
	r.ServeHTTP(w1, req1)
	if w1.Code != http.StatusForbidden {
		t.Errorf("expected 403 when CSRF cookie/header missing, got %d", w1.Code)
	}

	// Mismatched CSRF token should be rejected with 403
	tokenA := strings.Repeat("a", 64)
	tokenB := strings.Repeat("b", 64)
	req2 := httptest.NewRequest(http.MethodPost, "/mutate", nil)
	req2.AddCookie(&http.Cookie{Name: AuthCookieName, Value: "some.jwt.token"})
	req2.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: tokenA})
	req2.Header.Set(CSRFHeaderName, tokenB)
	w2 := httptest.NewRecorder()
	r.ServeHTTP(w2, req2)
	if w2.Code != http.StatusForbidden {
		t.Errorf("expected 403 on mismatched CSRF token, got %d", w2.Code)
	}

	// Matching double-submit CSRF token should succeed
	req3 := httptest.NewRequest(http.MethodPost, "/mutate", nil)
	req3.AddCookie(&http.Cookie{Name: AuthCookieName, Value: "some.jwt.token"})
	req3.AddCookie(&http.Cookie{Name: CSRFCookieName, Value: tokenA})
	req3.Header.Set(CSRFHeaderName, tokenA)
	w3 := httptest.NewRecorder()
	r.ServeHTTP(w3, req3)
	if w3.Code != http.StatusOK {
		t.Errorf("expected 200 on valid CSRF token, got %d", w3.Code)
	}
}

func TestValidateTokenRejectsInvalidAlgorithms(t *testing.T) {
	cfg := &config.Config{JWTSecret: []byte("0123456789abcdef0123456789abcdef")}

	noneToken := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.MapClaims{
		"user_id": float64(1),
		"role":    "admin",
		"exp":     time.Now().Add(time.Hour).Unix(),
	})
	unsignedStr, err := noneToken.SignedString(jwt.UnsafeAllowNoneSignatureType)
	if err != nil {
		t.Fatalf("failed to create none token: %v", err)
	}

	if _, err := ValidateToken(cfg, unsignedStr); err == nil {
		t.Error("expected alg=none token to be rejected")
	}

	hsToken := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": float64(1),
		"role":    "admin",
		"exp":     time.Now().Add(time.Hour).Unix(),
	})
	signedStr, err := hsToken.SignedString(cfg.JWTSecret)
	if err != nil {
		t.Fatalf("failed to sign token: %v", err)
	}

	claims, err := ValidateToken(cfg, signedStr)
	if err != nil {
		t.Fatalf("expected valid HS256 token to succeed, got %v", err)
	}
	if claims.UserID != 1 || claims.Role != "admin" {
		t.Errorf("unexpected claims: %+v", claims)
	}
}

func TestRateLimiterMiddleware(t *testing.T) {
	r := gin.New()
	rl := NewRateLimiter(2, time.Minute)
	r.POST("/login", rl.Middleware(), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	for i := 0; i < 2; i++ {
		req := httptest.NewRequest(http.MethodPost, "/login", nil)
		req.RemoteAddr = "127.0.0.1:12345"
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("request %d expected 200, got %d", i+1, w.Code)
		}
	}

	req3 := httptest.NewRequest(http.MethodPost, "/login", nil)
	req3.RemoteAddr = "127.0.0.1:12345"
	w3 := httptest.NewRecorder()
	r.ServeHTTP(w3, req3)
	if w3.Code != http.StatusTooManyRequests {
		t.Errorf("expected 429 after rate limit exceeded, got %d", w3.Code)
	}
}
