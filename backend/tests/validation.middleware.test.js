const express = require('express');
const request = require('supertest');

const { validateRequest } = require('../src/middleware/validation');
const { validateData, ValidationSchemas } = require('../src/utils/validation');

describe('Validation utility', () => {
    test('valid login payload passes', () => {
        const payload = {
            email: 'user@example.com',
            password: 'secret123',
        };

        const result = validateData(payload, ValidationSchemas.login);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    test('missing required login field fails', () => {
        const payload = {
            password: 'secret123',
        };

        const result = validateData(payload, ValidationSchemas.login);
        expect(result.isValid).toBe(false);
        expect(result.errors.some((err) => err.field === 'email')).toBe(true);
    });

    test('nested wildcard order fields pass for valid payload', () => {
        const payload = {
            shop: '65f1a2b3c4d5e6f7a8b9c0d1',
            products: [
                {
                    product: '65f1a2b3c4d5e6f7a8b9c0d2',
                    quantity: 2,
                    unitPrice: 120,
                },
            ],
        };

        const result = validateData(payload, ValidationSchemas.createOrder);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });

    test('nested wildcard order fields fail when product is missing', () => {
        const payload = {
            shop: '65f1a2b3c4d5e6f7a8b9c0d1',
            products: [
                {
                    quantity: 2,
                    unitPrice: 120,
                },
            ],
        };

        const result = validateData(payload, ValidationSchemas.createOrder);
        expect(result.isValid).toBe(false);
        expect(result.errors.some((err) => err.field === 'products.*.product')).toBe(true);
    });

    test('visit coordinates validation passes with nested object', () => {
        const payload = {
            shop: '65f1a2b3c4d5e6f7a8b9c0d1',
            geoLocation: {
                type: 'Point',
                coordinates: [72.8777, 19.076],
            },
        };

        const result = validateData(payload, ValidationSchemas.createVisit);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
    });
});

describe('Validation middleware', () => {
    function createAppForSchema(schemaName) {
        const app = express();
        app.use(express.json());
        app.post('/test', validateRequest(schemaName), (req, res) => {
            res.status(201).json({ success: true });
        });
        return app;
    }

    test('returns 201 for valid createOrder payload', async () => {
        const app = createAppForSchema('createOrder');

        const response = await request(app)
            .post('/test')
            .send({
                shop: '65f1a2b3c4d5e6f7a8b9c0d1',
                products: [
                    {
                        product: '65f1a2b3c4d5e6f7a8b9c0d2',
                        quantity: 1,
                        unitPrice: 99,
                    },
                ],
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
    });

    test('returns 400 with standardized errors for invalid payload', async () => {
        const app = createAppForSchema('createOrder');

        const response = await request(app)
            .post('/test')
            .send({
                shop: '',
                products: [],
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('Validation failed');
        expect(Array.isArray(response.body.errors)).toBe(true);
        expect(response.body.errors.length).toBeGreaterThan(0);
        expect(response.body.errors[0]).toHaveProperty('field');
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('location schema exists and validates request with 400 (not 500)', async () => {
        const app = createAppForSchema('updateLocation');

        const response = await request(app)
            .post('/test')
            .send({
                longitude: 72.8777,
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Validation failed');
    });

    test('unknown schema returns 500', async () => {
        const app = createAppForSchema('unknownSchema');

        const response = await request(app)
            .post('/test')
            .send({ any: 'payload' });

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
    });
});
