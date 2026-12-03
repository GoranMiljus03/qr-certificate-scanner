# QR Certificate Scanner

Tool that reads the QR code from an animal health certificate and fills in a slaughter registration form, replacing manual data entry.

## Components
- PHP API with a MySQL database
- Chrome extension that scans the QR code with the webcam
- Demo page and tests

## Run locally
1. Install XAMPP and copy the project into htdocs.
2. Import the SQL file into MySQL (phpMyAdmin).
3. Set the database connection in the config file.
4. Load the extension in Chrome (chrome://extensions → Load unpacked).
