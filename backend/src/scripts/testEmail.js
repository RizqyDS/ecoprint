require("dotenv").config();

const resend = require("../config/resend");

const testEmail = async () => {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: "rizqysyahputraa@gmail.com",
      subject: "Arkaz - Resend Email Test",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px;">
          <h2 style="color: #284333;">Arkaz Studio</h2>
          <p>Hello!</p>
          <p>
            This is a test email from Arkaz backend.
          </p>
          <p>
            Resend integration is working successfully.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error("Email failed:", error);
      return;
    }

    console.log("Email sent successfully!");
    console.log("Email ID:", data.id);
  } catch (error) {
    console.error("Error:", error.message);
  }
};

testEmail();