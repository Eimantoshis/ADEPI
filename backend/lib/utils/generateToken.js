import jwt from 'jsonwebtoken';

export const generateTokenAndSetCookie = (userId, res) => {
    const token = jwt.sign({userId}, process.env.JWT_SECRET, {
        expiresIn: '12h'
    })



    res.cookie('jwt', token, {
        maxAge: 12 * 60 * 60 * 1000, // 12 hours (work shift duration?)
        httpOnly: true, 
        sameSite: 'strict',
        secure: process.env.NODE_ENV !== 'development', 
    })
}