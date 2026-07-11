package utils

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestTokenUsesSecretAvailableAtOperationTime(t *testing.T) {
	t.Setenv("JWT_SECRET", "first-secret")
	token, err := GenerateToken(42)
	require.NoError(t, err)

	t.Setenv("JWT_SECRET", "second-secret")
	_, err = ValidateToken(token)
	assert.Error(t, err)

	t.Setenv("JWT_SECRET", "first-secret")
	userID, err := ValidateToken(token)
	require.NoError(t, err)
	assert.Equal(t, 42, userID)
}
