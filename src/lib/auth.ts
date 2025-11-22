import { NextRequest } from 'next/server'
import { prisma } from './prisma'
import { JsonWebTokenError } from 'jsonwebtoken';
import jwt from 'jsonwebtoken'

/**
 * TODO: Implement authentication utilities
 * 
 * This file should contain helper functions for:
 * 1. Verifying JWT tokens
 * 2. Extracting user from request
 * 3. Verifying admin access
 * 4. Password hashing and comparison (using bcrypt)
 */

/**
 * TODO: Verify user authentication
 * 
 * This function should:
 * 1. Extract token from Authorization header or cookies
 * 2. Verify JWT token
 * 3. Get user from database
 * 4. Return user or null
 */
export async function verifyAuth(request: NextRequest) {
  // TODO: Implement authentication verification
  // Example:
  // const token = request.headers.get('Authorization')?.replace('Bearer ', '')
  // if (!token) return null
  // 
  // const decoded = jwt.verify(token, process.env.JWT_SECRET!)
  // const user = await prisma.user.findUnique({ where: { id: decoded.userId } })
  // return user

  try{
    const token=request.headers.get("Authorization")?.replace("Bearer ","")||request.cookies.get("token")?.value;
    if (!token) return null
    const decoded=jwt.verify(token, process.env.JWT_SECRET!) as {userId:string};
    const user = await prisma.user.findUnique({where:{id:decoded.userId},
    select:{id:true,email:true,name:true,role:true}})

    if (!user) {
      console.log("User not found");
      return null
    }

    return user

  }catch(err){
    console.error("Authentication error:",err);
    if (err instanceof JsonWebTokenError) {
      console.error("Invalid JWT token");
    }
    return null

  }

  
}

/**
 * TODO: Verify admin access
 * 
 * This function should:
 * 1. Verify user authentication
 * 2. Check if user role is ADMIN
 * 3. Return user or null
 */
export async function verifyAdmin(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user || user.role !== 'ADMIN') {
    return null
  }
  return user
}

/**
 * TODO: Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  // TODO: Implement password hashing
   const bcrypt = require('bcryptjs')
   return await bcrypt.hash(password, 10)

  }

/**
 * TODO: Compare password with hash
 */
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  // TODO: Implement password comparison
   const bcrypt = require('bcryptjs')
   return await bcrypt.compare(password, hash)
 
}

export  function generateToken(userIdInput: string): string {
  const token =  jwt.sign({ userId:userIdInput }, process.env.JWT_SECRET!, {
    expiresIn: '7d',
  })
  return token
}


// validation/auth.ts
import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: z
    .email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password must be at most 100 characters"),
});


// TypeScript type inferred from schema (optional but nice)
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email:z.email("Invalid email address"),
  password:z
    .string()
    .min(8,"Password must be at least 8 characters")
    .max(100,"Password must be at most 100 characters")
  
})

export type LoginInput=z.infer<typeof loginSchema>;
