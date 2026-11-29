package utils

import (
	"encoding/binary"
	"testing"
)

func TestValidateEmail(t *testing.T) {
	valid := []string{"user@example.com", "cake.chef@sweetshop.ru"}
	for _, email := range valid {
		if !ValidateEmail(email) {
			t.Errorf("expected email %q to be valid", email)
		}
	}

	invalid := []string{"", "not-an-email", "user@localhost", "Name <user@example.com>", "a@b"}
	for _, email := range invalid {
		if ValidateEmail(email) {
			t.Errorf("expected email %q to be invalid", email)
		}
	}
}

func TestValidatePassword(t *testing.T) {
	if err := ValidatePassword("short"); err == nil {
		t.Error("expected error for password shorter than 8 chars")
	}
	long73 := make([]byte, 73)
	for i := range long73 {
		long73[i] = 'a'
	}
	if err := ValidatePassword(string(long73)); err == nil {
		t.Error("expected error for password exceeding 72 bytes")
	}
	if err := ValidatePassword("StrongPass123!"); err != nil {
		t.Errorf("unexpected error for valid password: %v", err)
	}
}

func TestValidateSafeURL(t *testing.T) {
	if !ValidateSafeURL("", true) {
		t.Error("expected empty URL to be allowed when allowEmpty=true")
	}
	if ValidateSafeURL("", false) {
		t.Error("expected empty URL to fail when allowEmpty=false")
	}
	if !ValidateSafeURL("https://images.unsplash.com/photo-1.jpg", false) {
		t.Error("expected https URL to pass")
	}
	if !ValidateSafeURL("/uploads/cake_1.glb", false) {
		t.Error("expected root-relative URL to pass")
	}

	dangerous := []string{
		"javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"//evil.example.com/payload.js",
		"vbscript:msgbox(1)",
	}
	for _, u := range dangerous {
		if ValidateSafeURL(u, false) {
			t.Errorf("expected dangerous URL %q to be rejected", u)
		}
	}
}

func TestEscapeLike(t *testing.T) {
	got := EscapeLike("100%_cake!")
	want := "100!%!_cake!!"
	if got != want {
		t.Errorf("EscapeLike got %q, want %q", got, want)
	}
}

func TestValidateModelFileContent(t *testing.T) {
	// Valid GLB header: "glTF" + version 2 + length 12
	glb := make([]byte, 12)
	copy(glb[:4], "glTF")
	binary.LittleEndian.PutUint32(glb[4:8], 2)
	binary.LittleEndian.PutUint32(glb[8:12], 12)
	if err := ValidateModelFileContent(".glb", glb); err != nil {
		t.Errorf("expected valid .glb header to pass, got: %v", err)
	}

	// Disguised HTML payload as .glb
	if err := ValidateModelFileContent(".glb", []byte("<html><script>alert(1)</script></html>")); err == nil {
		t.Error("expected HTML disguised as .glb to fail")
	}

	// Valid GLTF
	if err := ValidateModelFileContent(".gltf", []byte(`{"asset":{"version":"2.0"}}`)); err != nil {
		t.Errorf("expected valid .gltf to pass, got: %v", err)
	}

	// Invalid GLTF missing asset
	if err := ValidateModelFileContent(".gltf", []byte(`{"scenes":[]}`)); err == nil {
		t.Error("expected .gltf without asset field to fail")
	}
}
