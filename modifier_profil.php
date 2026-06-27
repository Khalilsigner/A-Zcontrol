<?php
require 'config.php'; // Contient session_start(), headers CORS, PDO

if (!isset($_SESSION['user'])) {
    echo json_encode(['success' => false, 'message' => 'Vous devez être connecté.']);
    exit;
}

$userId = $_SESSION['user']['id'];

// 1. Récupération des données textuelles classiques (via $_POST car on envoie aussi un fichier)
$name = htmlspecialchars($_POST['name'] ?? '');
// L'email ne doit pas être modifié depuis ce formulaire. On le récupère de la session.
$email = $_SESSION['user']['email'];
$password = $_POST['password'] ?? '';

if (empty($name)) {
    echo json_encode(['success' => false, 'message' => 'Le nom et l\'email sont obligatoires.']);
    exit;
}

try {
    // 2. Gestion de l'image (Avatar)
    $avatarPath = $_SESSION['user']['avatar'] ?? 'uploads/default.png'; // Valeur par défaut actuelle

    if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $fileTmpPath = $_FILES['avatar']['tmp_name'];
        $fileName = $_FILES['avatar']['name'];
        
        // Sécuriser l'extension du fichier
        $fileExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
        $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

        if (in_array($fileExtension, $allowedExtensions)) {
            // On renomme le fichier pour éviter les doublons (ex: avatar_1_1718292.png)
            $newFileName = 'avatar_' . $userId . '_' . time() . '.' . $fileExtension;
            $uploadFileDir = 'uploads/';
            
            // Créer le dossier s'il n'existe pas
            if(!is_dir($uploadFileDir)){
                mkdir($uploadFileDir, 0755, true);
            }

            $dest_path = $uploadFileDir . $newFileName;

            if(move_uploaded_file($fileTmpPath, $dest_path)) {
                $avatarPath = $dest_path; // Nouveau chemin de l'image réussi
            }
        }
    }

    // 3. Traitement de la requête SQL de base
    $sql = "UPDATE users SET name = ?, avatar = ? WHERE id = ?";
    $params = [$name, $avatarPath, $userId];

    // 4. Si l'utilisateur a saisi un NOUVEAU mot de passe, on l'ajoute à la requête
    if (!empty($password)) {
        if (strlen($password) < 6) {
            echo json_encode(['success' => false, 'message' => 'Le mot de passe doit faire au moins 6 caractères.']);
            exit;
        }
        $hashed_password = password_hash($password, PASSWORD_DEFAULT);
        $sql = "UPDATE users SET name = ?, avatar = ?, password = ? WHERE id = ?";
        $params = [$name, $avatarPath, $hashed_password, $userId];
    }

    // Exécution de la mise à jour
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    // 5. Mise à jour de la session PHP pour l'affichage en temps réel
    $_SESSION['user']['name'] = $name;
    $_SESSION['user']['avatar'] = $avatarPath; // Le chemin de l'avatar est maintenant mis à jour
    // On s'assure de ne pas perdre le rôle lors de la mise à jour de la session

    echo json_encode([
        'success' => true, 
        'message' => 'Profil mis à jour avec succès !',
        'user' => $_SESSION['user']
    ]);

} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur SQL : ' . $e->getMessage()]);
}
?>