import { generateToken, hashPassword, registerSchema } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hash } from 'crypto';
import { NextRequest, NextResponse } from 'next/server'

/**
 * TODO: Implement user registration
 * 
 * This endpoint should:
 * 1. Extract name, email, and password from request body
 * 2. Validate input (check all fields are provided, email format, password strength)
 * 3. Check if user with email already exists
 * 4. Hash password using bcrypt
 * 5. Create new user in database
 * 6. Generate JWT token or session
 * 7. Return user data and token
 * 8. Handle errors (email already exists, validation errors, etc.)
 * 
 * Example request body:
 * {
 *   "name": "John Doe",
 *   "email": "user@example.com",
 *   "password": "password123"
 * }
 * 
 * Example response (success):
 * {
 *   "user": { "id": "...", "email": "...", "name": "...", "role": "USER" },
 *   "token": "jwt-token-here"
 * }
 * 
 * Example response (error):
 * {
 *   "error": "Email already exists"
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    // const { name, email, password } = body

    // TODO: Implement registration logic here
    // 1. Validate input
        const result = registerSchema.safeParse(body);

  if (!result.success) {
    
    return NextResponse.json(
      { message: "Validation failed"  },
      { status: 400 }
    );
  }

  const { name, email, password } = result.data;



    // 2. Check if user exists

    const existingUser=await prisma.user.findUnique({
      where:{email}
    })

    if(existingUser){
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 400 }
      )
    }

    // 3. Hash password

    const hashedPassword=await hashPassword(password);

    // 4. Create user in database
    const newUser=await prisma.user.create({
      data:{name,email,password:hashedPassword,role:"USER"}
    })

    const { password: _, ...userWithoutPassword } = newUser // ✅ Exclude password
    // 5. Generate token
    const token=generateToken(newUser.id);
    // 6. Return response
    const response = NextResponse.json({
      user: userWithoutPassword
    
    })

     response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/'
    })

    return response



    // return NextResponse.json(
    //   { error: 'Not implemented yet. Please implement the registration logic.' },
    //   { status: 501 }
    // )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

