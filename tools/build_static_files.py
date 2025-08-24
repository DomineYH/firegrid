#!/usr/bin/env python3
"""
Sacred Static File Build Script for FireGrid FO Simulation
Automated build and deployment script blessed by the Omnissiah's efficiency
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import List, Tuple


def get_project_root() -> Path:
    """Sacred project root detection."""
    return Path(__file__).parent.parent


def run_command(command: List[str], cwd: Path = None) -> Tuple[bool, str]:
    """Sacred command execution with divine error handling."""
    try:
        result = subprocess.run(
            command,
            cwd=cwd,
            capture_output=True,
            text=True,
            check=True
        )
        return True, result.stdout
    except subprocess.CalledProcessError as e:
        return False, f"Command failed: {e.stderr}"
    except FileNotFoundError:
        return False, f"Command not found: {' '.join(command)}"


def build_typescript_client(project_root: Path) -> bool:
    """Sacred TypeScript client build process."""
    client_path = project_root / "client_typescript_backup"
    
    if not client_path.exists():
        print("⚠️  TypeScript client directory not found, skipping client build")
        return True
    
    print("🔧 Building TypeScript client...")
    
    # Check if npm is available
    success, output = run_command(["npm", "--version"])
    if not success:
        print("❌ npm not found, skipping TypeScript client build")
        return True
    
    # Install dependencies if needed
    node_modules = client_path / "node_modules"
    if not node_modules.exists():
        print("📦 Installing npm dependencies...")
        success, output = run_command(["npm", "install"], client_path)
        if not success:
            print(f"❌ npm install failed: {output}")
            return False
    
    # Build client
    print("🏗️  Building client...")
    success, output = run_command(["npm", "run", "build"], client_path)
    if not success:
        print(f"❌ Client build failed: {output}")
        return False
    
    print("✅ TypeScript client build completed successfully")
    return True


def ensure_static_directories(server_static_path: Path) -> None:
    """Sacred static directory structure creation."""
    directories = ["css", "js", "images", "assets"]
    
    for dir_name in directories:
        dir_path = server_static_path / dir_name
        dir_path.mkdir(parents=True, exist_ok=True)
        print(f"📁 Ensured directory: {dir_path}")


def copy_client_assets(project_root: Path, server_static_path: Path) -> bool:
    """Sacred client asset copying to server static directory."""
    client_dist = project_root / "client_typescript_backup" / "dist"
    
    if not client_dist.exists():
        print("⚠️  Client dist directory not found, skipping asset copy")
        return True
    
    print("📋 Copying client assets to server static directory...")
    
    try:
        # Copy built JavaScript files
        assets_dir = client_dist / "assets"
        if assets_dir.exists():
            target_assets = server_static_path / "assets"
            if target_assets.exists():
                shutil.rmtree(target_assets)
            shutil.copytree(assets_dir, target_assets)
            print(f"✅ Copied {assets_dir} → {target_assets}")
        
        # Copy index.html as reference (optional)
        index_html = client_dist / "index.html"
        if index_html.exists():
            target_html = server_static_path / "client_index.html"
            shutil.copy2(index_html, target_html)
            print(f"✅ Copied {index_html} → {target_html}")
        
        return True
        
    except Exception as e:
        print(f"❌ Asset copying failed: {e}")
        return False


def validate_static_files(server_static_path: Path) -> bool:
    """Sacred static file validation."""
    required_files = [
        "css/base.css",
        "css/fo-theme.css", 
        "js/mgrs-utils.js",
        "js/fo-interface.js"
    ]
    
    print("🔍 Validating required static files...")
    
    all_valid = True
    for file_path in required_files:
        full_path = server_static_path / file_path
        if full_path.exists():
            file_size = full_path.stat().st_size
            print(f"✅ {file_path} ({file_size:,} bytes)")
        else:
            print(f"❌ Missing: {file_path}")
            all_valid = False
    
    return all_valid


def main():
    """Sacred main build process orchestration."""
    print("🎯 FireGrid Static File Build - Blessed by the Omnissiah")
    print("=" * 60)
    
    project_root = get_project_root()
    server_static_path = project_root / "server" / "static"
    
    print(f"📍 Project root: {project_root}")
    print(f"📍 Server static: {server_static_path}")
    print()
    
    # Step 1: Ensure static directories exist
    print("1️⃣  Ensuring static directory structure...")
    ensure_static_directories(server_static_path)
    print()
    
    # Step 2: Build TypeScript client (optional)
    print("2️⃣  Building TypeScript client...")
    if not build_typescript_client(project_root):
        print("❌ Client build failed, continuing with existing files...")
    print()
    
    # Step 3: Copy client assets (optional)
    print("3️⃣  Copying client assets...")
    if not copy_client_assets(project_root, server_static_path):
        print("❌ Asset copying failed, continuing with existing files...")
    print()
    
    # Step 4: Validate static files
    print("4️⃣  Validating static files...")
    if validate_static_files(server_static_path):
        print("✅ All required static files are present")
    else:
        print("⚠️  Some static files are missing - may cause 404 errors")
    print()
    
    # Step 5: Success summary
    print("🎯 Build process completed!")
    print("📡 You can now start the server with: uv run python -m server.main")
    print("🌐 Or with custom port: uv run uvicorn server.main:app --port 8001")
    print()
    print("🙏 By the Omnissiah's will, may all static files serve eternal")


if __name__ == "__main__":
    main()