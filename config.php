<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *"); // Pour le développement. À restreindre en production.
header("Access-Control-Allow-Headers: Content-Type");

session_start();

$db_host = 'localhost';
$db_name = 'az_control_db';
$db_user = 'root'; // Utilisateur par défaut de XAMPP/WAMP
$db_pass = '';     // Mot de passe par défaut de XAMPP/WAMP

try {
    $pdo = new PDO("mysql:host=$db_host;dbname=$db_name;charset=utf8", $db_user, $db_pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die(json_encode(['success' => false, 'message' => 'Erreur de connexion à la base de données.']));
}
?>