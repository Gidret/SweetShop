package utils

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"errors"
	"net/mail"
	"net/url"
	"strings"
)

var allowedCategories = map[string]bool{
	"cakes":       true,
	"eclairs":     true,
	"macarons":    true,
	"cheesecakes": true,
	"cupcakes":    true,
	"tarts":       true,
	"mousse":      true,
	"rolls":       true,
	"chocolate":   true,
}

// ValidateEmail checks that an email address parses cleanly and has a valid domain part.
func ValidateEmail(raw string) bool {
	if len(raw) == 0 || len(raw) > 250 {
		return false
	}
	addr, err := mail.ParseAddress(raw)
	if err != nil || addr.Address != raw {
		return false
	}
	parts := strings.Split(raw, "@")
	return len(parts) == 2 && strings.Contains(parts[1], ".")
}

// ValidatePassword checks password length constraints compatible with bcrypt (8..72 bytes).
func ValidatePassword(password string) error {
	if len(password) < 8 {
		return errors.New("Пароль должен быть не менее 8 символов")
	}
	if len([]byte(password)) > 72 {
		return errors.New("Пароль не должен превышать 72 байта")
	}
	return nil
}

// ValidateCategory checks that a product category belongs to the allowed catalog taxonomy.
func ValidateCategory(category string) bool {
	return allowedCategories[category]
}

// ValidateSafeURL verifies that a URL uses http/https or a root-relative path without protocol smuggling.
func ValidateSafeURL(raw string, allowEmpty bool) bool {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return allowEmpty
	}
	if strings.HasPrefix(trimmed, "/") && !strings.HasPrefix(trimmed, "//") {
		return !strings.ContainsAny(trimmed, "\r\n<>\"'")
	}
	u, err := url.Parse(trimmed)
	if err != nil {
		return false
	}
	scheme := strings.ToLower(u.Scheme)
	return (scheme == "https" || scheme == "http") && u.Host != ""
}

// EscapeLike escapes SQL LIKE special characters (%, _, !) using '!' as the ESCAPE character and caps length.
func EscapeLike(s string) string {
	if len(s) > 100 {
		s = s[:100]
	}
	replacer := strings.NewReplacer(
		"!", "!!",
		"%", "!%",
		"_", "!_",
	)
	return replacer.Replace(s)
}

// ValidateModelFileContent inspects uploaded .glb or .gltf bytes to prevent disguised HTML/SVG/executables.
func ValidateModelFileContent(ext string, data []byte) error {
	switch ext {
	case ".glb":
		// Binary glTF starts with magic "glTF" (0x46546C67) and version 1 or 2.
		if len(data) < 12 || !bytes.Equal(data[:4], []byte("glTF")) {
			return errors.New("Файл не является корректной бинарной 3D-моделью .glb")
		}
		version := binary.LittleEndian.Uint32(data[4:8])
		if version != 1 && version != 2 {
			return errors.New("Неподдерживаемая версия .glb файла")
		}
		return nil
	case ".gltf":
		if !json.Valid(data) {
			return errors.New("Файл .gltf должен содержать корректный JSON")
		}
		var doc map[string]interface{}
		if err := json.Unmarshal(data, &doc); err != nil {
			return errors.New("Некорректная структура .gltf JSON")
		}
		if _, ok := doc["asset"]; !ok {
			return errors.New("Файл .gltf не содержит обязательного поля asset")
		}
		return nil
	default:
		return errors.New("Разрешены только 3D-модели .glb или .gltf")
	}
}
