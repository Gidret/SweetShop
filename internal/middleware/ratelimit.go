package middleware

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type rateEntry struct {
	timestamps []time.Time
	lastSeen   time.Time
}

// RateLimiter provides thread-safe per-IP sliding-window rate limiting with memory cleanup.
type RateLimiter struct {
	mu      sync.Mutex
	entries map[string]*rateEntry
	limit   int
	window  time.Duration
}

// NewRateLimiter creates a per-IP rate limiter allowing limit requests per window.
func NewRateLimiter(limit int, window time.Duration) *RateLimiter {
	rl := &RateLimiter{
		entries: make(map[string]*rateEntry),
		limit:   limit,
		window:  window,
	}
	return rl
}

// Middleware returns a Gin middleware enforcing this rate limit.
func (rl *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()
		cutoff := now.Add(-rl.window)

		rl.mu.Lock()
		// Periodic cleanup when map grows to avoid unbounded memory usage.
		if len(rl.entries) > 1000 {
			for k, entry := range rl.entries {
				if entry.lastSeen.Before(cutoff) {
					delete(rl.entries, k)
				}
			}
		}

		entry, exists := rl.entries[ip]
		if !exists {
			entry = &rateEntry{}
			rl.entries[ip] = entry
		}

		valid := entry.timestamps[:0]
		for _, ts := range entry.timestamps {
			if ts.After(cutoff) {
				valid = append(valid, ts)
			}
		}
		entry.timestamps = valid
		entry.lastSeen = now

		if len(entry.timestamps) >= rl.limit {
			rl.mu.Unlock()
			c.JSON(http.StatusTooManyRequests, gin.H{
				"error": "Слишком много запросов. Повторите попытку чуть позже.",
			})
			c.Abort()
			return
		}

		entry.timestamps = append(entry.timestamps, now)
		rl.mu.Unlock()
		c.Next()
	}
}
