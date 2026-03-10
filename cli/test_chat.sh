#!/bin/bash
# Test script to run chat command 5 times and capture output

OUTPUT_FILE="/tmp/chat_test_$(date +%s).txt"
echo "Testing chat command 5 times..." > "$OUTPUT_FILE"
echo "Output will be saved to: $OUTPUT_FILE"
echo "" >> "$OUTPUT_FILE"

for i in 1 2 3 4 5; do
    echo "=== Run $i ===" >> "$OUTPUT_FILE"
    timeout 15 bun run src/index.ts chat "hello" -m ollama/phi4-mini 2>&1 >> "$OUTPUT_FILE"
    echo "EXIT_CODE: $?" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
    sleep 1
done

echo "Test completed. Results:"
cat "$OUTPUT_FILE"
