"""
AIF-C01 题库功能自动化测试
"""
from playwright.sync_api import sync_playwright
import json

def test():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 900})

        results = []

        def log(msg, ok=True):
            status = "✅" if ok else "❌"
            results.append(f"{status} {msg}")
            print(f"{status} {msg}")

        try:
            # 1. 加载页面
            page.goto("http://localhost:8080/", wait_until="networkidle", timeout=15000)
            log("页面加载成功")

            # 等待题目渲染
            page.wait_for_selector("#question-text", timeout=5000)
            log("题目DOM元素已渲染")

            # 2. 检查题号
            counter = page.text_content("#current-num")
            total = page.text_content("#total-num")
            log(f"题号显示: {counter} / {total}", counter == "1" and total == "452")

            # 3. 检查题干内容
            q_text = page.text_content("#question-text")
            log(f"题干有内容 (长度={len(q_text)})", len(q_text) > 20)

            # 4. 检查选项
            options = page.query_selector_all(".option")
            log(f"选项数量: {len(options)}", len(options) == 4)

            # 5. 选择答案并提交
            # 第一题答案是B
            page.click(".option[data-letter='B'] input")
            page.click("#submit-btn")
            page.wait_for_timeout(500)

            # 检查解析是否显示
            expl_visible = page.is_visible("#explanation")
            log("提交后解析显示", expl_visible)

            # 检查正确标记
            correct_opt = page.query_selector(".option.correct")
            log("正确选项高亮", correct_opt is not None)

            # 6. 测试下一题
            page.click("#next-btn")
            page.wait_for_timeout(500)
            counter2 = page.text_content("#current-num")
            log(f"下一题: 题号变为 {counter2}", counter2 == "2")

            # 7. 测试语言切换
            page.click(".lang-btn[data-lang='en']")
            page.wait_for_timeout(500)
            q_text_en = page.text_content("#question-text")
            # 英文题干应该包含 "A company" 或英文文字
            is_english = any(c in q_text_en for c in ['A company', 'The', 'Which', 'What'])
            log(f"切换英文后题干: {q_text_en[:50]}...", is_english)

            # 切回中文
            page.click(".lang-btn[data-lang='zh']")
            page.wait_for_timeout(300)

            # 8. 测试收藏
            page.click("#fav-btn")
            page.wait_for_timeout(300)
            fav_active = page.evaluate("document.getElementById('fav-btn').classList.contains('active')")
            log("收藏激活", fav_active)

            # 检查统计更新
            fav_count = page.text_content("#stat-fav")
            log(f"收藏统计: {fav_count}", fav_count == "1")

            # 9. 检查导航面板
            nav_items = page.query_selector_all(".nav-item")
            log(f"导航面板题数: {len(nav_items)}", len(nav_items) == 452)

            # 检查已答标记
            answered_items = page.query_selector_all(".nav-item.answered")
            log(f"已答标记数: {len(answered_items)}", len(answered_items) >= 1)

            # 10. 进度统计
            answered_stat = page.text_content("#stat-answered")
            log(f"进度统计: {answered_stat}/452", answered_stat == "1")

            # 11. 测试跳转到第5题
            page.click(".nav-item[data-qid='5']")
            page.wait_for_timeout(500)
            counter5 = page.text_content("#current-num")
            log(f"跳转第5题: 题号={counter5}", counter5 == "5")

            # 12. 截图
            page.screenshot(path="/mnt/c/Users/ZHANG KEREN/Desktop/aws-aif-c01-exam/test-screenshot-1.png")
            log("截图1已保存")

            # 切换英文再截图
            page.click(".lang-btn[data-lang='en']")
            page.wait_for_timeout(300)
            page.screenshot(path="/mnt/c/Users/ZHANG KEREN/Desktop/aws-aif-c01-exam/test-screenshot-2-en.png")
            log("英文截图已保存")

            # 切回中文，跳到一道多选题（题40）
            page.click(".lang-btn[data-lang='zh']")
            page.click(".nav-item[data-qid='40']")
            page.wait_for_timeout(500)
            # 检查是否多选题
            meta = page.text_content("#question-meta")
            log(f"题40(多选)标签: {meta}", "多选" in meta or "Multiple" in meta)

            # 多选提交测试
            page.click(".option[data-letter='B'] input")
            page.click(".option[data-letter='C'] input")
            page.click("#submit-btn")
            page.wait_for_timeout(500)
            expl_visible = page.is_visible("#explanation")
            log("多选题提交成功", expl_visible)

            page.screenshot(path="/mnt/c/Users/ZHANG KEREN/Desktop/aws-aif-c01-exam/test-screenshot-3-multiple.png")
            log("多选题截图已保存")

            # 13. 测试 hotspot 题（第114题）
            page.click(".nav-item[data-qid='114']")
            page.wait_for_timeout(500)
            meta114 = page.text_content("#question-meta")
            log(f"题114(Hotspot)标签: {meta114}", "热点" in meta114 or "Hotspot" in meta114)
            expl114 = page.is_visible("#explanation")
            log("Hotspot题显示解析", expl114)

            page.screenshot(path="/mnt/c/Users/ZHANG KEREN/Desktop/aws-aif-c01-exam/test-screenshot-4-hotspot.png")
            log("Hotspot截图已保存")

        except Exception as e:
            log(f"测试异常: {str(e)}", ok=False)
            # 截图保存错误状态
            try:
                page.screenshot(path="/mnt/c/Users/ZHANG KEREN/Desktop/aws-aif-c01-exam/test-screenshot-error.png")
            except:
                pass

        browser.close()

        # 汇总
        print("\n" + "=" * 50)
        print("测试汇总:")
        print("=" * 50)
        for r in results:
            print(r)
        ok_count = sum(1 for r in results if r.startswith("✅"))
        fail_count = sum(1 for r in results if r.startswith("❌"))
        print(f"\n通过: {ok_count}, 失败: {fail_count}")


if __name__ == "__main__":
    test()
