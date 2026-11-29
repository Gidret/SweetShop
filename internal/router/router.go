package router

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"sweetshop/internal/config"
	"sweetshop/internal/handlers"
	"sweetshop/internal/middleware"

	"github.com/gin-gonic/gin"
)

// Setup creates and configures the Gin engine with security middleware, rate limiting, and routes.
func Setup(cfg *config.Config) *gin.Engine {
	if cfg.IsProduction {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	_ = r.SetTrustedProxies(nil)

	r.Use(middleware.CORS(cfg))
	r.Use(middleware.SecurityHeaders(cfg))
	r.Use(middleware.CSRF())

	// Serve only validated .glb / .gltf files from uploads with safe MIME types.
	r.GET("/uploads/:filename", serveSafeModelUpload(cfg))

	authLimiter := middleware.NewRateLimiter(15, time.Minute).Middleware()
	uploadLimiter := middleware.NewRateLimiter(10, time.Minute).Middleware()

	auth := func(roles ...string) gin.HandlerFunc {
		return middleware.Auth(cfg, roles...)
	}

	// Auth & CSRF bootstrap
	r.GET("/api/csrf-token", handlers.CSRFTokenHandler(cfg))
	r.GET("/api/auth/session", handlers.SessionHandler(cfg))
	r.POST("/api/register", authLimiter, handlers.RegisterHandler(cfg))
	r.POST("/api/login", authLimiter, handlers.LoginHandler(cfg))
	r.POST("/api/logout", handlers.LogoutHandler(cfg))

	// Product catalogue & 3D model upload
	r.GET("/api/products", handlers.GetProductsHandler)
	r.GET("/api/products/:id", handlers.GetProductByIDHandler)
	r.POST("/api/products", auth("seller", "admin"), handlers.CreateProductHandler)
	r.DELETE("/api/products/:id", auth("seller", "admin"), handlers.DeleteProductHandler)
	r.POST("/api/upload", uploadLimiter, auth("seller", "admin"), handlers.UploadModelHandler(cfg))

	// Cart & purchases
	r.GET("/api/cart", auth(), handlers.GetCartHandler)
	r.POST("/api/cart", auth(), handlers.AddToCartHandler)
	r.DELETE("/api/cart/:id", auth(), handlers.RemoveFromCartHandler)
	r.POST("/api/checkout", auth(), handlers.CheckoutHandler)
	r.GET("/api/purchases", auth(), handlers.GetPurchasesHandler)

	// Profile
	r.GET("/api/profile", auth(), handlers.GetProfileHandler)
	r.PUT("/api/profile", auth(), handlers.UpdateProfileHandler)

	// Admin panel
	r.GET("/api/admin/users", auth("admin"), handlers.AdminGetUsersHandler)
	r.PUT("/api/admin/users/:id/role", auth("admin"), handlers.AdminUpdateRoleHandler)
	r.DELETE("/api/admin/users/:id", auth("admin"), handlers.AdminDeleteUserHandler)
	r.GET("/api/admin/purchases", auth("admin"), handlers.AdminGetAllPurchasesHandler)

	return r
}

func serveSafeModelUpload(cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		name := filepath.Base(c.Param("filename"))
		ext := strings.ToLower(filepath.Ext(name))
		if name == "." || name == ".." || (ext != ".glb" && ext != ".gltf") {
			c.Status(http.StatusNotFound)
			return
		}

		fullPath := filepath.Join(cfg.UploadDir, name)
		info, err := os.Stat(fullPath)
		if err != nil || info.IsDir() {
			c.Status(http.StatusNotFound)
			return
		}

		if ext == ".glb" {
			c.Header("Content-Type", "model/gltf-binary")
		} else {
			c.Header("Content-Type", "model/gltf+json")
		}
		c.Header("Cache-Control", "public, max-age=3600")
		c.File(fullPath)
	}
}
