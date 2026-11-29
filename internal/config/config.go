package config

import (
	"crypto/rand"
	"encoding/hex"
	"log"
	"os"
	"path/filepath"
	"strings"
)

// Config holds all application configuration loaded from environment variables.
type Config struct {
	AppEnv        string
	IsProduction  bool
	CookieSecure  bool
	JWTSecret     []byte
	DBDSN         string
	AdminPassword string
	Port          string
	CORSOrigins   []string
	UploadDir     string
}

// Load reads .env (if present in cwd or project root) and environment variables,
// validating security-critical settings.
func Load() *Config {
	loadEnvFile(".env")
	rootDir := findProjectRoot()
	if rootDir != "" {
		loadEnvFile(filepath.Join(rootDir, ".env"))
	}

	appEnv := strings.ToLower(getEnv("APP_ENV", "development"))
	isProd := appEnv == "production"

	cookieSecure := strings.EqualFold(getEnv("COOKIE_SECURE", ""), "true") || isProd

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		if isProd {
			log.Fatal("JWT_SECRET environment variable is required in production")
		}
		buf := make([]byte, 32)
		if _, err := rand.Read(buf); err != nil {
			log.Fatal("Failed to generate ephemeral JWT secret: ", err)
		}
		jwtSecret = hex.EncodeToString(buf)
		log.Println("WARNING: JWT_SECRET not set; generated ephemeral random key for this process")
	} else if isProd && len(jwtSecret) < 32 {
		log.Fatal("JWT_SECRET must be at least 32 characters in production")
	}

	dsn := os.Getenv("DB_DSN")
	if dsn == "" {
		log.Fatal("DB_DSN environment variable is required")
	}

	adminPassword := os.Getenv("ADMIN_PASSWORD")
	port := getEnv("PORT", "8080")
	uploadDir := getEnv("UPLOAD_DIR", "uploads")
	if !filepath.IsAbs(uploadDir) && rootDir != "" {
		uploadDir = filepath.Join(rootDir, uploadDir)
	}

	originsStr := getEnv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173")
	rawOrigins := strings.Split(originsStr, ",")
	origins := make([]string, 0, len(rawOrigins))
	for _, o := range rawOrigins {
		trimmed := strings.TrimSpace(o)
		if trimmed != "" && trimmed != "*" {
			origins = append(origins, trimmed)
		}
	}

	return &Config{
		AppEnv:        appEnv,
		IsProduction:  isProd,
		CookieSecure:  cookieSecure,
		JWTSecret:     []byte(jwtSecret),
		DBDSN:         dsn,
		AdminPassword: adminPassword,
		Port:          port,
		CORSOrigins:   origins,
		UploadDir:     uploadDir,
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
