#!/bin/bash

# Get the current working directory
CWD=$(pwd)

# Initialize a counter for renaming
i=1

# Find all files in the current directory, sort them alphabetically (case-insensitive)
# and then loop through each file.
# The 'find . -maxdepth 1 -type f' ensures only files in the current directory are considered.
# 'sort -V' provides natural sorting (e.g., file10 comes after file9).
while IFS= read -r file; do
    # Skip the script itself if it's in the same directory and you run it from there
    if [[ "$(basename "$0")" == "$(basename "$file")" ]]; then
        continue
    fi

    # Get the file extension
    extension="${file##*.}"

    # Get the base name of the file (without path)
    filename=$(basename "$file")

    # Construct the new filename
    new_filename="video${i}.${extension}"

    # Rename the file
    mv "$file" "$new_filename"

    echo "Renamed '$filename' to '$new_filename'"

    # Increment the counter
    ((i++))
done < <(find . -maxdepth 1 -type f -print0 | xargs -0 ls -v)

echo "Renaming complete."
