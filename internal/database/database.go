package database

import (
	"log"
	"os"
	"time"

	"sweetshop/internal/config"
	"sweetshop/internal/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

// DB is the global database handle.
var DB *gorm.DB

// Init opens a MySQL connection, configures pool limits, runs migrations, and seeds initial data.
func Init(cfg *config.Config) {
	if err := os.MkdirAll(cfg.UploadDir, 0750); err != nil {
		log.Fatal("Failed to create upload directory: ", err)
	}

	var err error
	DB, err = gorm.Open(mysql.Open(cfg.DBDSN), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to MySQL: ", err)
	}

	sqlDB, err := DB.DB()
	if err != nil {
		log.Fatal("Failed to obtain underlying sql.DB: ", err)
	}
	sqlDB.SetMaxIdleConns(10)
	sqlDB.SetMaxOpenConns(50)
	sqlDB.SetConnMaxLifetime(30 * time.Minute)

	if err := DB.AutoMigrate(&models.User{}, &models.Product{}, &models.CartItem{}, &models.Purchase{}); err != nil {
		log.Fatal("Failed to run migrations: ", err)
	}

	seedAdmin(cfg)
	seedProducts()
}

func seedAdmin(cfg *config.Config) {
	var count int64
	if err := DB.Model(&models.User{}).Count(&count).Error; err != nil {
		log.Fatal("Failed to count users: ", err)
	}
	if count > 0 {
		return
	}

	if len(cfg.AdminPassword) < 8 {
		log.Println("WARNING: ADMIN_PASSWORD is unset or shorter than 8 characters; skipping initial admin seed")
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.AdminPassword), 12)
	if err != nil {
		log.Fatal("Failed to hash admin password: ", err)
	}

	admin := models.User{
		Login:    "YaRcOO",
		Fio:      "Корнев Ярослав",
		Tel:      "8(999)000-00-00",
		Email:    "admin@sweet.ru",
		Password: string(hash),
		Role:     "admin",
	}
	if err := DB.Create(&admin).Error; err != nil {
		log.Fatal("Failed to create admin user: ", err)
	}
}

func seedProducts() {
	var count int64
	if err := DB.Model(&models.Product{}).Count(&count).Error; err != nil {
		log.Fatal("Failed to count products: ", err)
	}
	if count > 2 {
		return
	}

	starterProducts := []models.Product{
		{UserID: 1, Category: "cakes", Title: "Клубничный муссовый торт", Description: "Нежный ягодный мусс с зеркальной глазурью", Price: 2400, OldPrice: 2890, WeightGrams: 1200, ImageURL: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"},
		{UserID: 1, Category: "cakes", Title: "Шоколадный Прага Люкс", Description: "Три слоя бельгийского шоколада и абрикосовый конфитюр", Price: 2950, OldPrice: 3400, WeightGrams: 1500, ImageURL: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=600"},
		{UserID: 1, Category: "cakes", Title: "Красный бархат с малиной", Description: "Сливочно-сырный крем и свежая малина", Price: 2150, OldPrice: 0, WeightGrams: 1100, ImageURL: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"},
		{UserID: 1, Category: "eclairs", Title: "Фисташковый эклер", Description: "Заварное тесто с натуральной иранской фисташкой", Price: 350, OldPrice: 420, WeightGrams: 110, ImageURL: "https://images.unsplash.com/photo-1612203985729-70726954388c?w=600"},
		{UserID: 1, Category: "eclairs", Title: "Эклер Солёная карамель", Description: "Хрустящий кракелин и домашняя сливочная карамель", Price: 320, OldPrice: 0, WeightGrams: 105, ImageURL: "https://images.unsplash.com/photo-1558326567-98ae2405596b?w=600"},
		{UserID: 1, Category: "macarons", Title: "Сет Макаронс «Париж» (12 шт)", Description: "Лаванда, фисташка, малина, маракуйя и солёная карамель", Price: 1490, OldPrice: 1790, WeightGrams: 240, ImageURL: "https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=600"},
		{UserID: 1, Category: "cheesecakes", Title: "Чизкейк Сан-Себастьян", Description: "Баскский обожжённый чизкейк с кремовой текстурой", Price: 1990, OldPrice: 2300, WeightGrams: 950, ImageURL: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600"},
		{UserID: 1, Category: "cupcakes", Title: "Капкейки «Черничный пломбир»", Description: "Набор из 6 капкейков с шапочкой из крем-чиза", Price: 1190, OldPrice: 1390, WeightGrams: 480, ImageURL: "https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?w=600"},
	}

	for _, p := range starterProducts {
		if err := DB.Where(models.Product{Title: p.Title}).FirstOrCreate(&p).Error; err != nil {
			log.Printf("Failed to seed product %q: %v", p.Title, err)
		}
	}
}
