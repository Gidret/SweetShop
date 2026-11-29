package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoadEnvFile(t *testing.T) {
	dir := t.TempDir()
	envPath := filepath.Join(dir, ".env")
	content := "# comment\nTEST_SWEET_KEY=\"quoted_value\"\nexport TEST_SWEET_TWO=plain_val\n"
	if err := os.WriteFile(envPath, []byte(content), 0600); err != nil {
		t.Fatalf("failed to write temp env: %v", err)
	}

	t.Cleanup(func() {
		_ = os.Unsetenv("TEST_SWEET_KEY")
		_ = os.Unsetenv("TEST_SWEET_TWO")
	})

	loadEnvFile(envPath)

	if got := os.Getenv("TEST_SWEET_KEY"); got != "quoted_value" {
		t.Errorf("TEST_SWEET_KEY = %q, want quoted_value", got)
	}
	if got := os.Getenv("TEST_SWEET_TWO"); got != "plain_val" {
		t.Errorf("TEST_SWEET_TWO = %q, want plain_val", got)
	}
}

func TestLoadFromSubdirectoryFindsProjectRootEnv(t *testing.T) {
	root := t.TempDir()
	sub := filepath.Join(root, "cmd", "server")
	if err := os.MkdirAll(sub, 0750); err != nil {
		t.Fatalf("mkdir failed: %v", err)
	}
	if err := os.WriteFile(filepath.Join(root, "go.mod"), []byte("module test\n"), 0600); err != nil {
		t.Fatalf("write go.mod failed: %v", err)
	}
	if err := os.WriteFile(filepath.Join(root, ".env"), []byte("JWT_SECRET=0123456789abcdef0123456789abcdef\nDB_DSN=test_dsn\n"), 0600); err != nil {
		t.Fatalf("write .env failed: %v", err)
	}

	t.Setenv("JWT_SECRET", "")
	t.Setenv("DB_DSN", "")
	_ = os.Unsetenv("JWT_SECRET")
	_ = os.Unsetenv("DB_DSN")

	t.Chdir(sub)
	cfg := Load()

	if cfg.DBDSN != "test_dsn" {
		t.Errorf("DBDSN = %q, want test_dsn", cfg.DBDSN)
	}
	if cfg.UploadDir != filepath.Join(root, "uploads") {
		t.Errorf("UploadDir = %q, want %q", cfg.UploadDir, filepath.Join(root, "uploads"))
	}
}
