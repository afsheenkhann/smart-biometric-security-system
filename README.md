
# 🔐 Smart Biometric Security System

### Fingerprint-Based Smart Access Monitoring Dashboard

A smart biometric security project designed to demonstrate fingerprint-based authentication and real-time access monitoring through a web dashboard.

The system combines biometric identification with a digital monitoring interface, allowing users to view access information, fingerprint IDs, temperature readings, access counts and the latest access timestamps.

## ✨ Key Features

- **Fingerprint Authentication:** Identifies registered fingerprints.
- **Access Monitoring:** Displays the current access status.
- **Fingerprint Identification:** Shows the detected fingerprint ID.
- **Temperature Monitoring:** Displays temperature readings.
- **Access Counter:** Tracks the number of access events.
- **Last Access Time:** Displays the latest recorded access timestamp.
- **Live Dashboard:** Automatically refreshes displayed information.

## 🛠️ Technologies Used

- ESP-32 microcontroller
- HTML, CSS and JavaScript
- Node.js
- Blynk IoT Platform
- Fingerprint Sensor
- LCD Display
- DS3231 Real-Time Clock (RTC)

## 📊 Blynk Datastream Mapping

| Virtual Pin | Datastream |
|---|---|
| V0 | Access_Status |
| V1 | Fingerprint_ID |
| V2 | Temperature |
| V3 | Access_Counter |
| V4 | Last_Access_Time |

## 🎯 Project Objective

To explore how biometric authentication and IoT-based monitoring can be combined to develop a smart security solution with a user-friendly digital interface.

