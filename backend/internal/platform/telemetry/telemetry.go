package telemetry

import (
	"context"
	"log/slog"
	"os"

	"github.com/gin-gonic/gin"
	otelgin "go.opentelemetry.io/contrib/instrumentation/github.com/gin-gonic/gin/otelgin"
	otel "go.opentelemetry.io/otel"
	otlptracegrpc "go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/sdk/resource"
	oteltrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.34.0"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

// serviceName returns the service name used as the OpenTelemetry resource
// attribute. This is what groups spans by service in Jaeger.
func serviceName() string {
	if name := os.Getenv("SERVICE_NAME"); name != "" {
		return name
	}
	return "todo-backend"
}

// InitTracer initializes the OpenTelemetry tracer provider.
func InitTracer() func(context.Context) error {
	ctx := context.Background()

	// Create the OTLP gRPC exporter.
	// grpc.NewClient connects lazily, so we don't block startup if the
	// collector isn't ready yet.
	conn, err := grpc.NewClient(
		"otel-collector:4317", // OTLP gRPC receiver address
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	)
	if err != nil {
		slog.Error("failed to create gRPC connection to collector", "error", err)
		os.Exit(1)
	}

	exporter, err := otlptracegrpc.New(ctx, otlptracegrpc.WithGRPCConn(conn))
	if err != nil {
		slog.Error("failed to create trace exporter", "error", err)
		os.Exit(1)
	}

	// Describe this service so traces are attributed to "todo-backend"
	// (otherwise Jaeger shows "unknown_service:...").
	res, err := resource.New(ctx,
		resource.WithAttributes(semconv.ServiceName(serviceName())),
	)
	if err != nil {
		slog.Error("failed to create resource", "error", err)
		os.Exit(1)
	}

	// Create a new tracer provider with the batch span processor.
	bsp := oteltrace.NewBatchSpanProcessor(exporter)
	tracerProvider := oteltrace.NewTracerProvider(
		oteltrace.WithSampler(oteltrace.AlwaysSample()),
		oteltrace.WithSpanProcessor(bsp),
		oteltrace.WithResource(res),
	)
	otel.SetTracerProvider(tracerProvider)

	// Propagate W3C trace context so incoming/outgoing requests stay linked.
	otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
		propagation.TraceContext{},
		propagation.Baggage{},
	))

	// Set the global error handler
	otel.SetErrorHandler(otel.ErrorHandlerFunc(func(err error) {
		slog.Error("OpenTelemetry error", "error", err)
	}))

	return tracerProvider.Shutdown
}

// GinMiddleware returns a Gin middleware for OpenTelemetry tracing.
func GinMiddleware() gin.HandlerFunc {
	return otelgin.Middleware(serviceName())
}
