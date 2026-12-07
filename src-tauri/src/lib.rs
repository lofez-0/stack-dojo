/// 웹 화면(dist)을 담은 창 하나를 띄운다. 서버·네트워크 없이 exe 안의 파일만 쓴다.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
