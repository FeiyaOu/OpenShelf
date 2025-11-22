import { comparePassword, generateToken, loginSchema } from '@/lib/auth'
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server'

/**
 * TODO: Implement user login
 * 
 * This endpoint should:
 * 1. Extract email and password from request body
 * 2. Validate input (check if email and password are provided)
 * 3. Find user in database by email
 * 4. Compare password hash using bcrypt
 * 5. Generate JWT token or session
 * 6. Return user data and token
 * 7. Handle errors (user not found, wrong password, etc.)
 * 
 * Example request body:
 * {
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
 *   "error": "Invalid credentials"
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    // const { email, password } = body

   

    // TODO: Implement authentication logic here
    // 1. Validate input
    const result = loginSchema.safeParse(body);
    if(!result.success){
      return NextResponse.json(
        { error: "Invalid input" },
        { status: 400 }     
      )
    }
    const {email,password}=result.data;

    // 2. Find user in database

    const  responseUser=await prisma.user.findUnique(
      {where:{email}}
    )
    if(!responseUser){
      return NextResponse.json(
        {error:"Invalid email"},
        {status:401}
      )
    }

    // 3. Verify password

    const isPasswordValid=await comparePassword(password,responseUser.password);
    
    if(!isPasswordValid){
      return NextResponse.json(
        {error:"Invalid password"},
        {status:401}
      ) 
    }

   const { password: _, ...userWithoutPassword } = responseUser // ✅ Exclude password



    // 4. Generate token
 const token=generateToken(responseUser.id);
 


    // 5. Return response
    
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
    //   { error: 'Not implemented yet. Please implement the login logic.' },
    //   { status: 501 }
    // )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

