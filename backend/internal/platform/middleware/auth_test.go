package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

func TestAuthMiddlewareRejectsMalformedAuthorizationHeader(t *testing.T) {
	gin.SetMode(gin.TestMode)

	for _, header := range []string{"token", "Basic token", "Bearer "} {
		t.Run(header, func(t *testing.T) {
			router := gin.New()
			router.Use(AuthMiddleware())
			router.GET("/api/tasks", func(c *gin.Context) {
				c.Status(http.StatusNoContent)
			})

			request := httptest.NewRequest(http.MethodGet, "/api/tasks", nil)
			request.Header.Set("Authorization", header)
			response := httptest.NewRecorder()

			assert.NotPanics(t, func() { router.ServeHTTP(response, request) })
			assert.Equal(t, http.StatusUnauthorized, response.Code)
		})
	}
}
