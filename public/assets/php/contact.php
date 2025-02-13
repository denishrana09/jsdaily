<?php require("PHPMailer/PHPMailerAutoload.php");

// ADD your Email and Name
$recipientEmail='denish@jsdaily.org';
$recipientName='Denish Rana';

//collect the posted variables into local variables before calling $mail = new mailer

$senderName = $_POST['contact-name'];
$senderPhone = $_POST['contact-phone'];
$senderEmail= $_POST['contact-email'];
$senderSubject = 'New Message From ' . $senderName;

//Create a new PHPMailer instance
$mail = new PHPMailer(true);

//Set who the message is to be sent from
$mail->setFrom($recipientEmail, $recipientName);
//Set an alternative reply-to address
$mail->addReplyTo($senderEmail,$senderName);
//Set who the message is to be sent to
$mail->addAddress($senderEmail, $senderName );
//Set the subject line
$mail->Subject = $senderSubject;

$mail->Body = "To view the message, please use an HTML compatible email viewer!"; // optional, comment out and test

$mail->MsgHTML($body);
$mail->AddAddress($recipientEmail, $recipientName);

//$mail-&gt;AddAttachment("images/phpmailer.gif"); // attachment
//$mail-&gt;AddAttachment("images/phpmailer_mini.gif"); // attachment

//now make those variables the body of the emails
$message = '<html><body>';
$message .= '<table rules="all" style="border:1px solid #666;width:300px;" cellpadding="10">';
$message .= ($senderName) ? "<tr style='background: #eee;'><td><strong>Name:</strong> </td><td>" . $senderName . "</td></tr>" : '';
$message .= ($senderPhone) ?"<tr><td><strong>Phone:</strong> </td><td>" . $senderPhone . "</td></tr>" : '';
$message .= ($senderEmail) ?"<tr><td><strong>Email:</strong> </td><td>" . $senderEmail . "</td></tr>" : '';
$message .= "</table>";
$message .= "</body></html>";

$mail->Body = $message;

// $mail->Body="
// Name:$senderName<br/>
// Email: $senderEmail<br/>
// Suburb: $senderSubject<br/>
// Message: $senderMessage";

if(!$mail->Send()) {
	echo '<div class="alert alert-danger" role="alert">Error: '. $mail->ErrorInfo.'</div>';
} else {
	echo '<div class="alert alert-success" role="alert">Thank you. We will contact you shortly.</div>';
}

// send discord link

// ADD your Email and Name
$discordRecipientEmail=$_POST['contact-email'];
$discordRecipientName=$_POST['contact-name'];

//collect the posted variables into local variables before calling $mail = new mailer

$discordSenderName = 'Denish Rana';
$discordSenderPhone = $_POST['contact-phone'];
$discordSenderEmail= 'denish@jsdaily.org';
$discordSenderSubject = 'Link to join JSDaily Community';

//Create a new PHPMailer instance
$discordMail = new PHPMailer(true);

//Set who the message is to be sent from
$discordMail->setFrom($discordRecipientEmail, $discordRecipientName);
//Set an alternative reply-to address
$discordMail->addReplyTo($discordSenderEmail,$discordSenderName);
//Set who the message is to be sent to
$discordMail->addAddress($discordSenderEmail, $discordSenderName );
//Set the subject line
$discordMail->Subject = $discordSenderSubject;

$discordMail->Body = "To view the message, please use an HTML compatible email viewer!"; // optional, comment out and test

$discordMail->MsgHTML($body);
$discordMail->AddAddress($discordRecipientEmail, $discordRecipientName);

//$discordMail-&gt;AddAttachment("images/phpmailer.gif"); // attachment
//$discordMail-&gt;AddAttachment("images/phpmailer_mini.gif"); // attachment

//now make those variables the body of the emails
$message = '<html><body>';
$message = "<p>Community link is <a href='https://discord.gg/FsTDSvgg' target='_blank'>here</a></p>";
$message .= "</body></html>";

$discordMail->Body = $message;

// $discordMail->Body="
// Name:$discordSenderName<br/>
// Email: $discordSenderEmail<br/>
// Suburb: $discordSenderSubject<br/>
// Message: $senderMessage";

$discordMail->Send()
// if(!$discordMail->Send()) {
// 	echo '<div class="alert alert-danger" role="alert">Error: '. $discordMail->ErrorInfo.'</div>';
// } else {
// 	echo '<div class="alert alert-success" role="alert">Thank you. We will contact you shortly.</div>';
// }



?>