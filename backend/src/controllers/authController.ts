import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../services/db';

const JWT_SECRET = process.env.JWT_SECRET || 'intelliroute_super_secret_key_12345!';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, phone, address, vehicleType, mileage } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userRole = role === 'ADMIN' ? 'ADMIN' : role === 'RIDER' ? 'RIDER' : 'CUSTOMER';

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: userRole,
        },
      });

      if (userRole === 'CUSTOMER') {
        await tx.customer.create({
          data: {
            userId: user.id,
            phone: phone || null,
            address: address || null,
            latitude: 12.9716, // Bangalore default
            longitude: 77.5946,
          },
        });
      } else if (userRole === 'RIDER') {
        await tx.rider.create({
          data: {
            userId: user.id,
            phone: phone || null,
            status: 'OFFLINE',
            vehicleType: vehicleType || 'BIKE',
            mileage: mileage ? parseFloat(mileage) : 40.0,
            fuel: 5.0,
            currentLat: 12.9716,
            currentLng: 77.5946,
          },
        });
      }

      return user;
    });

    const token = jwt.sign(
      { id: result.id, email: result.email, name: result.name, role: result.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: result.id,
        email: result.email,
        name: result.name,
        role: result.role,
      },
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Registration failed', details: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        customer: true,
        rider: true,
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profile: user.role === 'CUSTOMER' ? user.customer : user.role === 'RIDER' ? user.rider : null,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed', details: error.message });
  }
};

export const getProfile = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        customer: true,
        rider: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profile: user.role === 'CUSTOMER' ? user.customer : user.role === 'RIDER' ? user.rider : null,
      },
    });
  } catch (error: any) {
    console.error('Get profile error:', error);
    return res.status(500).json({ error: 'Failed to retrieve profile', details: error.message });
  }
};
