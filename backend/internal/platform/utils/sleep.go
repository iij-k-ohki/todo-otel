package utils

import (
	"math/rand"
	"time"
)

// RandomSleep sleeps for a random duration between 100 and 200 milliseconds.
// It is used to add artificial latency so traces are easier to inspect.
func RandomSleep() {
	sleepDuration := time.Duration(100+rand.Intn(100)) * time.Millisecond
	time.Sleep(sleepDuration)
}
