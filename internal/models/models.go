package models

import "time"

// User represents a registered user (buyer, seller, or admin).
type User struct {
	ID       uint   `gorm:"primaryKey;autoIncrement" json:"id"`
	Login    string `gorm:"type:varchar(250);uniqueIndex;not null" json:"login"`
	Fio      string `gorm:"type:varchar(250);not null" json:"fio"`
	Tel      string `gorm:"type:varchar(20);not null" json:"tel"`
	Email    string `gorm:"type:varchar(250);uniqueIndex;not null" json:"email"`
	Password string `gorm:"type:varchar(250);not null" json:"-"`
	Role     string `gorm:"type:enum('user','seller','admin');default:'user';not null" json:"role"`
}

// Product represents a dessert available in the shop.
type Product struct {
	ID          uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	UserID      uint      `gorm:"not null;index" json:"user_id"`
	Category    string    `gorm:"type:varchar(100);not null;default:'cakes';index" json:"category"`
	Title       string    `gorm:"type:varchar(250);not null" json:"title"`
	Description string    `gorm:"type:text;not null" json:"description"`
	Price       float64   `gorm:"type:decimal(10,2);not null" json:"price"`
	OldPrice    float64   `gorm:"type:decimal(10,2);default:0" json:"old_price"`
	WeightGrams int       `gorm:"not null" json:"weight_grams"`
	ImageURL    string    `gorm:"type:varchar(500)" json:"image_url"`
	Model3DURL  string    `gorm:"type:varchar(250)" json:"model_3d_url"`
	CreatedAt   time.Time `gorm:"autoCreateTime" json:"created_at"`
}

// CartItem is one line in a user's shopping cart.
type CartItem struct {
	ID        uint    `gorm:"primaryKey;autoIncrement" json:"id"`
	UserID    uint    `gorm:"not null;index" json:"user_id"`
	ProductID uint    `gorm:"not null;index" json:"product_id"`
	Product   Product `gorm:"foreignKey:ProductID;constraint:OnDelete:CASCADE;" json:"product"`
	Quantity  int     `gorm:"default:1;not null" json:"quantity"`
}

// Purchase records a completed order line.
type Purchase struct {
	ID           uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	UserID       uint      `gorm:"not null;index" json:"user_id"`
	User         User      `gorm:"foreignKey:UserID;constraint:OnDelete:CASCADE;" json:"user"`
	ProductTitle string    `gorm:"type:varchar(250);not null" json:"product_title"`
	Quantity     int       `gorm:"not null;default:1" json:"quantity"`
	Price        float64   `gorm:"type:decimal(10,2);not null" json:"price"`
	PurchaseDate time.Time `gorm:"autoCreateTime" json:"purchase_date"`
}
