<?php
$conn = new mysqli("localhost", "root", "", "employee");

if ($conn->connect_error) {
    die("Database connection failed");
}

$message = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST["name"]);
    $mobile = trim($_POST["mobile"]);
    $address = trim($_POST["address"]);
    $city = trim($_POST["city"]);
    $state = trim($_POST["state"]);
    $pincode = trim($_POST["pincode"]);

    if (
        $name === "" || $mobile === "" ||
        $address === "" || $city === "" ||
        $state === "" || $pincode === ""
    ) {
        $message = "Please fill in all fields.";
    } elseif (!preg_match("/^[0-9]{10}$/", $mobile)) {
        $message = "Enter a valid 10-digit mobile number.";
    } elseif (!preg_match("/^[0-9]{6}$/", $pincode)) {
        $message = "Enter a valid 6-digit PIN code.";
    } else {

        $sql = "INSERT INTO customer_details
                (full_name, mobile, address, city, state, pincode)
                VALUES (?, ?, ?, ?, ?, ?)";

        $stmt = $conn->prepare($sql);

        $stmt->bind_param(
            "ssssss",
            $name,
            $mobile,
            $address,
            $city,
            $state,
            $pincode
        );

        if ($stmt->execute()) {
            $message = "Your information has been submitted successfully!";
        } else {
            $message = "Something went wrong. Please try again.";
        }

        $stmt->close();
    }
}

$conn->close();
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Customer Information | Mumbai Made</title>

</head>

<body>

    <div class="form-container">

        <h1>Mumbai Made</h1>
        <h2>Customer Information</h2>

        <?php if ($message !== ""): ?>
            <p class="message">
                <?= htmlspecialchars($message) ?>
            </p>
        <?php endif; ?>

        <form method="POST" action="">

            <label>Full Name</label>
            <input type="text" name="name" placeholder="Enter your full name" maxlength="100" required>

            <label>Mobile Number</label>
            <input type="tel" name="mobile" placeholder="Enter 10-digit mobile number" pattern="[0-9]{10}"
                maxlength="10" required>

            <label>Full Address</label>
            <textarea name="address" placeholder="House number, street, area" required></textarea>

            <label>City</label>
            <input type="text" name="city" placeholder="Enter your city" required>

            <label>State</label>
            <input type="text" name="state" placeholder="Enter your state" required>

            <label>PIN Code</label>
            <input type="text" name="pincode" placeholder="Enter 6-digit PIN code" pattern="[0-9]{6}" maxlength="6"
                required>

            <button type="submit">Submit Information</button>

        </form>

    </div>

</body>

</html>