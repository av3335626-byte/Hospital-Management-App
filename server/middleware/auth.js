import jwt from 'jsonwebtoken';

import { User } from '../models/index.js';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password -refreshToken');

    if (!req.user || !req.user.isActive) {
      return res.status(401).json({ success: false, message: 'User account is inactive' });
    }

    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized for this action`,
      });
    }

    next();
  };
};

export const adminOnly = authorize('admin');
export const doctorOrAdmin = authorize('admin', 'doctor');
export const medicalStaff = authorize('admin', 'doctor', 'nurse');
export const receptionistOrAdmin = authorize('admin', 'receptionist');
