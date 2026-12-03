<?php
// How the "Forgot password" link is delivered.
//
//   'mode' => 'log'   The link is written to class-bulletin-api/logs/reset-links.log.
//                     Open that file and copy the newest link. No email setup needed (good for the demo).
//   'mode' => 'mail'  The link is sent with PHP's mail(). XAMPP needs its sendmail settings first.
//                     If sending fails, the link is written to the log file instead.
//
// 'app_url' is the address of the website (the Next.js app), used to build the link.
return [
    'mode'    => 'log',
    'app_url' => 'http://localhost:3000',
    'from'    => 'no-reply@classbulletin.local',
];