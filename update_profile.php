<?php
require 'config.php';

// Vérifier si l'utilisateur est connecté via la session PHP
if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'Accès non autorisé.']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$user_id = $_SESSION['user']['id'];

// Validation simple des données reçues
if (empty($data['name'])) {
    echo json_encode(['success' => false, 'message' => 'Le nom ne peut pas être vide.']);
    exit;
}

$name = $data['name'];
$avatar = $data['avatar'] ?? null; // L'avatar peut être null
$theme = $data['theme'] ?? null;   // Le thème peut être null

$sql_parts = ["name = ?", "avatar = ?", "theme = ?"];
$params = [$name, $avatar, json_encode($theme)];

// Mettre à jour le mot de passe uniquement s'il est fourni
if (!empty($data['password'])) {
    if (strlen($data['password']) < 6) {
        echo json_encode(['success' => false, 'message' => 'Le mot de passe doit contenir au moins 6 caractères.']);
        exit;
    }
    $hashed_password = password_hash($data['password'], PASSWORD_DEFAULT);
    $sql_parts[] = "password = ?";
    $params[] = $hashed_password;
}

$sql = "UPDATE users SET " . implode(', ', $sql_parts) . " WHERE id = ?";
$params[] = $user_id;

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

// Mettre à jour les informations dans la session PHP pour qu'elles soient à jour
$_SESSION['user']['name'] = $name;
$_SESSION['user']['avatar'] = $avatar;
$_SESSION['user']['theme'] = $theme;

echo json_encode(['success' => true, 'message' => 'Profil mis à jour avec succès !', 'user' => $_SESSION['user']]);
?>