require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Role = require('../models/Role');
const Config = require('../models/Config');
const Shop = require('../models/Shop');
const Product = require('../models/Product');
const Form = require('../models/Form');
const { defaultRoles, defaultConfigs } = require('../constants/defaults');

async function seedDatabase() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Clear existing data (optional)
        // await Promise.all([
        //   User.deleteMany({}),
        //   Role.deleteMany({}),
        //   Config.deleteMany({}),
        // ]);

        // Seed roles
        console.log('Seeding roles...');
        for (const roleData of defaultRoles) {
            const existingRole = await Role.findOne({ name: roleData.name });
            if (!existingRole) {
                await Role.create(roleData);
                console.log(`✓ Created role: ${roleData.name}`);
            } else {
                const mergedPermissions = Array.from(
                    new Set([...(existingRole.permissions || []), ...(roleData.permissions || [])])
                );

                const updates = {};

                if (existingRole.displayName !== roleData.displayName) {
                    updates.displayName = roleData.displayName;
                }

                if ((existingRole.description || '') !== (roleData.description || '')) {
                    updates.description = roleData.description;
                }

                const oldPermissions = (existingRole.permissions || []).slice().sort();
                const newPermissions = mergedPermissions.slice().sort();
                if (JSON.stringify(oldPermissions) !== JSON.stringify(newPermissions)) {
                    updates.permissions = mergedPermissions;
                }

                if (Object.keys(updates).length > 0) {
                    await Role.updateOne({ _id: existingRole._id }, { $set: updates });
                    console.log(`✓ Updated role: ${roleData.name}`);
                }
            }
        }

        // Seed configs
        console.log('Seeding configs...');
        for (const configData of defaultConfigs) {
            const exists = await Config.findOne({ key: configData.key });
            if (!exists) {
                await Config.create(configData);
                console.log(`✓ Created config: ${configData.key}`);
            }
        }

        // Seed super admin user (if not exists)
        console.log('Seeding super admin user...');
        const superAdminRole = await Role.findOne({ name: 'super_admin' });
        const adminExists = await User.findOne({ email: 'superadmin@example.com' });

        if (!adminExists) {
            const superAdmin = await User.create({
                firstName: 'Super',
                lastName: 'Admin',
                email: 'superadmin@example.com',
                phone: '+1234567890',
                password: 'Admin@123',
                role: superAdminRole._id,
                status: 'active',
            });
            console.log('✓ Created super admin user');
        }

        // Seed sample shops
        console.log('Seeding sample shops...');
        const shopsExist = await Shop.countDocuments();
        if (shopsExist === 0) {
            const shops = [
                {
                    shopName: 'ABC Store',
                    owner: 'John Doe',
                    email: 'abc@example.com',
                    phone: '+1111111111',
                    address: {
                        street: '123 Main St',
                        city: 'New York',
                        state: 'NY',
                        zipCode: '10001',
                        country: 'USA',
                    },
                    geoLocation: {
                        type: 'Point',
                        coordinates: [-74.006, 40.7128],
                    },
                    area: 'Downtown',
                    visitFrequency: 'weekly',
                    status: 'active',
                },
                {
                    shopName: 'XYZ Market',
                    owner: 'Jane Smith',
                    email: 'xyz@example.com',
                    phone: '+2222222222',
                    address: {
                        street: '456 Oak Ave',
                        city: 'Los Angeles',
                        state: 'CA',
                        zipCode: '90001',
                        country: 'USA',
                    },
                    geoLocation: {
                        type: 'Point',
                        coordinates: [-118.2437, 34.0522],
                    },
                    area: 'Downtown',
                    visitFrequency: 'biweekly',
                    status: 'active',
                },
            ];

            await Shop.insertMany(shops);
            console.log('✓ Created sample shops');
        }

        // Seed sample products
        console.log('Seeding sample products...');
        const productsExist = await Product.countDocuments();
        if (productsExist === 0) {
            const products = [
                {
                    productName: 'Product A',
                    productCode: 'PROD-001',
                    category: 'Electronics',
                    basePrice: 100,
                    sellingPrice: 150,
                    unit: 'piece',
                    quantity: 100,
                    status: 'active',
                },
                {
                    productName: 'Product B',
                    productCode: 'PROD-002',
                    category: 'Electronics',
                    basePrice: 200,
                    sellingPrice: 300,
                    unit: 'piece',
                    quantity: 50,
                    status: 'active',
                },
            ];

            await Product.insertMany(products);
            console.log('✓ Created sample products');
        }

        // Seed default forms
        console.log('Seeding forms...');
        const visitFormExists = await Form.findOne({ formName: 'visit' });
        if (!visitFormExists) {
            const visitForm = {
                formName: 'visit',
                displayName: 'Visit Form',
                description: 'Form for recording shop visits',
                fields: [
                    {
                        name: 'selfie',
                        displayName: 'Selfie',
                        type: 'image',
                        required: true,
                        order: 1,
                    },
                    {
                        name: 'notes',
                        displayName: 'Visit Notes',
                        type: 'textarea',
                        required: false,
                        placeholder: 'Add any notes about the visit',
                        order: 2,
                    },
                    {
                        name: 'orderAmount',
                        displayName: 'Order Amount',
                        type: 'number',
                        required: false,
                        order: 3,
                    },
                ],
                isActive: true,
            };

            await Form.create(visitForm);
            console.log('✓ Created visit form');
        }

        console.log('\n✓ Database seeding completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
}

seedDatabase();
