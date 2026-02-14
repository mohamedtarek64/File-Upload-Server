document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.getElementById('browse-btn');
    const uploadProgress = document.getElementById('upload-progress');
    const progressBar = document.getElementById('progress-bar');
    const uploadPercentage = document.getElementById('upload-percentage');
    const fileNameDisplay = document.getElementById('file-name');
    const statusText = document.getElementById('status-text');

    // Drag and Drop Events
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileUpload(files[0]);
        }
    });

    // Browse Button
    browseBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            handleFileUpload(fileInput.files[0]);
        }
    });

    function handleFileUpload(file) {
        // Reset UI
        uploadProgress.classList.remove('hidden');
        progressBar.style.width = '0%';
        uploadPercentage.innerText = '0%';
        fileNameDisplay.innerText = file.name;
        statusText.innerText = 'Initializing upload...';

        // Use XMLHttpRequest for progress events
        const xhr = new XMLHttpRequest();

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                const percentComplete = (event.loaded / event.total) * 100;
                const percentInt = Math.floor(percentComplete);
                progressBar.style.width = percentInt + '%';
                uploadPercentage.innerText = percentInt + '%';
                statusText.innerText = `Uploading... ${formatBytes(event.loaded)} / ${formatBytes(event.total)}`;
            }
        };

        xhr.onload = () => {
            if (xhr.status === 200) {
                statusText.innerText = 'Upload Complete!';
                progressBar.style.backgroundColor = '#4caf50'; // Green for success
                try {
                    const response = JSON.parse(xhr.responseText);
                    console.log('Server response:', response);
                } catch (e) {
                    console.error('Error parsing response', e);
                }
            } else {
                statusText.innerText = 'Upload Failed';
                progressBar.style.backgroundColor = '#cf6679'; // Red for error
            }
        };

        xhr.onerror = () => {
            statusText.innerText = 'Network Error';
            progressBar.style.backgroundColor = '#cf6679';
        };

        // Open connection
        xhr.open('POST', 'http://localhost:3000/upload', true);

        // Set header for filename (since we are sending raw binary)
        xhr.setRequestHeader('X-File-Name', file.name);

        // Send the file directly (streaming upload)
        xhr.send(file);
    }

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
});
