import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: Request) {
  try {
    const { fullName, email, subject, message } = await request.json();

    if (
      typeof fullName !== "string" ||
      typeof email !== "string" ||
      typeof subject !== "string" ||
      typeof message !== "string" ||
      !fullName.trim() ||
      !email.trim() ||
      !subject.trim() ||
      !message.trim()
    ) {
      return NextResponse.json(
        { error: "Please complete all fields." },
        { status: 400 }
      );
    }

    if (
      fullName.length > 150 ||
      email.length > 254 ||
      subject.length > 200 ||
      message.length > 5000
    ) {
      return NextResponse.json(
        { error: "One or more fields are too long." },
        { status: 400 }
      );
    }

    const gmailUser = process.env.GMAIL_USER;
    const gmailPassword = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPassword) {
      console.error("Gmail SMTP environment variables are missing.");

      return NextResponse.json(
        { error: "Email service is not configured yet." },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPassword,
      },
    });

    await transporter.sendMail({
      from: `"Rate-It Website" <${gmailUser}>`,
      to: "rateithelpdesk@gmail.com",
      replyTo: email.trim(),
      subject: `Rate-It Contact: ${subject.trim()}`,
      text: [
        "You have received a new message through the Rate-It website.",
        "",
        `Name: ${fullName.trim()}`,
        `Email: ${email.trim()}`,
        `Subject: ${subject.trim()}`,
        "",
        "Message:",
        message.trim(),
      ].join("\n"),
    });

    return NextResponse.json({
      success: true,
      message: "Your message has been emailed to Rate-It Support.",
    });
  } catch (error) {
    console.error("Contact email error:", error);

    return NextResponse.json(
      { error: "We could not send the email. Please try again." },
      { status: 500 }
    );
  }
}