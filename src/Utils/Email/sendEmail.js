import nodemailer from "nodemailer";

export const sendEmail=async({to,subject,html})=>{
    const transporter=nodemailer.createTransport({
        auth:{
            user:process.env.USER_EMAIL,
            pass:process.env.USER_PASSWORD
        },
        service:"gmail"
    })

    await transporter.sendMail({
        from:"SarahaApp <SarahaApp@gmail.com",
        to,
        subject,
        html
    })
}