# AI-Enabled Smart Domestic Waste Management Using Cloud Computing

## Project Overview

AI-Enabled Smart Domestic Waste Management is a project designed to improve household waste segregation using Artificial Intelligence and Cloud Computing.

The system aims to identify different types of household waste through image classification and provide users with appropriate disposal instructions. MobileNetV2 is selected as the candidate deep learning model because of its lightweight architecture and suitability for image classification.

The proposed architecture also includes cloud-based data management and an optional smart-bin monitoring module to support future waste collection planning.

## Objectives

- Identify common household waste using image classification.
- Provide appropriate waste disposal recommendations.
- Improve household waste segregation.
- Design a cloud-based system for storing classification records.
- Explore smart-bin monitoring for future waste collection management.
- Contribute to Sustainable Development Goal 9 (SDG 9).

## Technologies Used

- Python
- Artificial Intelligence
- Machine Learning
- Deep Learning
- MobileNetV2
- TensorFlow / Keras
- Image Classification
- Cloud Computing
- REST API
- Database Management

## Waste Categories

The proposed system considers the following categories:

1. Wet / Organic Waste – Food waste, vegetable peels.
2. Paper / Cardboard – Paper and cardboard boxes.
3. Plastic Waste – Plastic bottles and packaging.
4. Glass / Metal – Glass jars and metal cans.
5. E-Waste / Hazardous Waste – Batteries and bulbs.
6. Non-Recyclable Waste – Mixed residual waste.

## Proposed System Workflow

1. User captures or uploads an image of household waste.
2. Image preprocessing is performed.
3. MobileNetV2 is used as the candidate image classification model.
4. The system predicts the waste category after model training and integration.
5. Appropriate disposal guidance is displayed.
6. Classification records can be stored through the proposed cloud backend.

## System Architecture

The proposed system follows a three-tier architecture:

- **Edge Layer:** Mobile/Web Application and optional Smart Bin.
- **Cloud Layer:** API Gateway, AI Inference Service, and Database.
- **Management Layer:** Waste records, monitoring, and future collection planning.

## Current Implementation Status

This project is currently under development.

- Some application modules have been implemented.
- MobileNetV2 model training and testing are pending.
- Cloud deployment is part of the proposed future implementation.
- Smart-bin sensor integration is a planned extension.

The complete system has not yet been deployed or evaluated. No final model accuracy is claimed.

## Future Enhancements

- Complete dataset preparation and model training.
- Evaluate the classification model using accuracy, precision, recall, and F1-score.
- Integrate cloud-based database services.
- Implement smart-bin fill-level monitoring using ultrasonic sensors.
- Develop collector dashboards and waste collection alerts.
- Improve real-world classification performance.

## Sustainable Development Goal

This project aligns with **United Nations Sustainable Development Goal 9 (SDG 9): Industry, Innovation and Infrastructure**, by exploring how AI and cloud technologies can support innovative and sustainable waste-management infrastructure.

## Project Type

Academic Project – Artificial Intelligence and Machine Learning

## License

This project is intended for academic and educational purposes.
