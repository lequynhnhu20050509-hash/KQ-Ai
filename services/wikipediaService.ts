export const searchWikipedia = async (query: string): Promise<string> => {
  try {
    // Sử dụng API MediaWiki của Wikipedia tiếng Việt
    // action=query: truy vấn dữ liệu
    // prop=extracts: lấy nội dung tóm tắt
    // exintro: chỉ lấy phần mở đầu (trước mục lục)
    // explaintext: trả về văn bản thuần túy (không HTML)
    const endpoint = `https://vi.wikipedia.org/w/api.php?action=query&format=json&prop=extracts&exintro&explaintext&titles=${encodeURIComponent(query)}&origin=*`;

    const response = await fetch(endpoint);
    
    if (!response.ok) {
      throw new Error("Không thể kết nối đến Wikipedia.");
    }

    const data = await response.json();
    const pages = data.query.pages;
    const pageId = Object.keys(pages)[0];

    // Kiểm tra nếu không tìm thấy trang (pageId là -1)
    if (pageId === "-1") {
      return `### 📚 Wikipedia: Không tìm thấy
Không tìm thấy bài viết nào phù hợp với từ khóa "**${query}**".
*   Hãy thử kiểm tra lại chính tả.
*   Thử từ khóa tổng quát hơn.`;
    }

    const page = pages[pageId];
    const title = page.title;
    const extract = page.extract;

    if (!extract) {
      return `### 📚 Wikipedia: ${title}
Bài viết này tồn tại nhưng không có nội dung tóm tắt hoặc là một trang định hướng.
[Xem chi tiết trên Wikipedia](https://vi.wikipedia.org/wiki/${encodeURIComponent(title)})`;
    }

    // Format kết quả Markdown
    return `### 📚 Wikipedia: **${title}**

${extract}

---
🔗 [Đọc bài viết đầy đủ trên Wikipedia](https://vi.wikipedia.org/wiki/${encodeURIComponent(title)})`;

  } catch (error) {
    console.error("Wikipedia API Error:", error);
    throw new Error("Đã xảy ra lỗi khi tra cứu Wikipedia.");
  }
};