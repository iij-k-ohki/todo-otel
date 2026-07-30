package controllers

import (
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/tamago/todo-with-gemini/backend/internal/app/models"
	"github.com/tamago/todo-with-gemini/backend/internal/app/repositories"
	"github.com/tamago/todo-with-gemini/backend/internal/app/services"
	"github.com/tamago/todo-with-gemini/backend/internal/platform/utils"
	"go.opentelemetry.io/otel"
)

type TaskController struct {
	service services.TaskServiceInterface
}

func normalizeTaskTitle(title string) (string, bool) {
	normalizedTitle := strings.TrimSpace(title)
	return normalizedTitle, normalizedTitle != ""
}

func NewTaskController(service services.TaskServiceInterface) *TaskController {
	return &TaskController{service: service}
}

func (tc *TaskController) GetTasks(c *gin.Context) {
	utils.RandomSleep()
	ctx, span := otel.Tracer(tracerName).Start(c.Request.Context(), "TaskController.GetTasks")
	defer span.End()

	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in context"})
		return
	}

	tasks, err := tc.service.GetTasks(ctx, uint(userID.(int)))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to retrieve tasks"})
		return
	}

	c.JSON(http.StatusOK, tasks)
}

func (tc *TaskController) CreateTask(c *gin.Context) {
	utils.RandomSleep()
	ctx, span := otel.Tracer(tracerName).Start(c.Request.Context(), "TaskController.CreateTask")
	defer span.End()

	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in context"})
		return
	}

	var input models.TaskCreateInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	title, valid := normalizeTaskTitle(input.Title)
	if !valid {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Title is required"})
		return
	}

	task := models.Task{Title: title}
	createdTask, err := tc.service.CreateTask(ctx, &task, uint(userID.(int)))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create task"})
		return
	}

	c.JSON(http.StatusCreated, createdTask)
}

func (tc *TaskController) UpdateTask(c *gin.Context) {
	utils.RandomSleep()
	ctx, span := otel.Tracer(tracerName).Start(c.Request.Context(), "TaskController.UpdateTask")
	defer span.End()

	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in context"})
		return
	}

	taskID, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid task ID"})
		return
	}

	var input models.TaskUpdateInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	title, valid := normalizeTaskTitle(input.Title)
	if !valid {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Title is required"})
		return
	}

	task := models.Task{
		Title:     title,
		Completed: *input.Completed,
	}
	if err := tc.service.UpdateTask(ctx, &task, uint(taskID), uint(userID.(int))); err != nil {
		if errors.Is(err, repositories.ErrTaskNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update task"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Task updated successfully"})
}

func (tc *TaskController) DeleteTask(c *gin.Context) {
	utils.RandomSleep()
	ctx, span := otel.Tracer(tracerName).Start(c.Request.Context(), "TaskController.DeleteTask")
	defer span.End()

	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found in context"})
		return
	}

	taskID, err := strconv.ParseUint(c.Param("id"), 10, 32)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid task ID"})
		return
	}

	if err := tc.service.DeleteTask(ctx, uint(taskID), uint(userID.(int))); err != nil {
		if errors.Is(err, repositories.ErrTaskNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete task"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Task deleted successfully"})
}
