package dto

import "time"

// UserResponse represents safe user fields exposed by the API.
type UserResponse struct {
	ID    uint   `json:"id"`
	Login string `json:"login"`
	Fio   string `json:"fio"`
	Tel   string `json:"tel"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

// RegisterRequest holds payload for POST /api/register.
type RegisterRequest struct {
	Login    string `json:"login" binding:"required"`
	Fio      string `json:"fio" binding:"required"`
	Tel      string `json:"tel" binding:"required"`
	Email    string `json:"email" binding:"required"`
	Password string `json:"password" binding:"required"`
	Role     string `json:"role"`
}

// LoginRequest holds payload for POST /api/login.
type LoginRequest struct {
	Login    string `json:"login" binding:"required"`
	Password string `json:"password" binding:"required"`
}

// CreateProductRequest holds payload for POST /api/products.
type CreateProductRequest struct {
	Category    string  `json:"category"`
	Title       string  `json:"title" binding:"required"`
	Description string  `json:"description" binding:"required"`
	Price       float64 `json:"price" binding:"required"`
	OldPrice    float64 `json:"old_price"`
	WeightGrams int     `json:"weight_grams" binding:"required"`
	ImageURL    string  `json:"image_url"`
	Model3DURL  string  `json:"model_3d_url"`
}

// AddToCartRequest holds payload for POST /api/cart.
type AddToCartRequest struct {
	ProductID uint `json:"product_id" binding:"required"`
	Quantity  int  `json:"quantity"`
}

// UpdateProfileRequest holds payload for PUT /api/profile.
type UpdateProfileRequest struct {
	Fio   string `json:"fio" binding:"required"`
	Tel   string `json:"tel" binding:"required"`
	Email string `json:"email" binding:"required"`
}

// UpdateRoleRequest holds payload for PUT /api/admin/users/:id/role.
type UpdateRoleRequest struct {
	Role string `json:"role" binding:"required"`
}

// PurchaseUserSummary represents buyer fields nested in admin purchase records.
type PurchaseUserSummary struct {
	ID    uint   `json:"id"`
	Login string `json:"login"`
	Fio   string `json:"fio"`
	Tel   string `json:"tel"`
}

// AdminPurchaseResponse represents a purchase entry with safe buyer summary.
type AdminPurchaseResponse struct {
	ID           uint                 `json:"id"`
	UserID       uint                 `json:"user_id"`
	User         *PurchaseUserSummary `json:"user,omitempty"`
	ProductTitle string               `json:"product_title"`
	Quantity     int                  `json:"quantity"`
	Price        float64              `json:"price"`
	PurchaseDate time.Time            `json:"purchase_date"`
}
