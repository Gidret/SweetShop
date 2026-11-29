package main

import (
	"log"
	"net/http"
	"time"

	"sweetshop/internal/config"
	"sweetshop/internal/database"
	"sweetshop/internal/router"
)

func main() {
	cfg := config.Load()
	database.Init(cfg)

	engine := router.Setup(cfg)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           engine,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      60 * time.Second,
		IdleTimeout:       120 * time.Second,
	}

	log.Printf("Starting server on :%s", cfg.Port)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal("Failed to start server: ", err)
	}
}
