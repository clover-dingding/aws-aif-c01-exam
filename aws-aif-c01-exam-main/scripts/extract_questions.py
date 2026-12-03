#!/usr/bin/env python3
"""
AIF-C01 题库提取脚本 v3
改进选项解析：处理中文PDF选项A标记缺失的问题
"""

import fitz
import re
import json
import os

EN_PDF = "/mnt/c/Users/ZHANG KEREN/Downloads/AIF-C01 452题 英文 (11).pdf"
CN_PDF = "/mnt/c/Users/ZHANG KEREN/Downloads/AIF-C01 452题 中文 (11).pdf"
OUTPUT = "/mnt/c/Users/ZHANG KEREN/Desktop/aws-aif-c01-exam/data/questions.json"


def extract_pdf_text(pdf_path):
    doc = fitz.open(pdf_path)
    full_text = ""
    for page in doc:
        full_text += page.get_text()
    doc.close()
    full_text = full_text.replace("店铺：IT认证考试服务\n", "")
    full_text = full_text.replace("店铺：IT认证考试服务", "")
    full_text = re.sub(r'\n{3,}', '\n\n', full_text)
    return full_text


def split_questions(text, pattern):
    matches = list(re.finditer(pattern, text))
    questions = []
    for i, m in enumerate(matches):
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        content = text[start:end].strip()
        questions.append(content)
    return questions


def parse_options_smart(options_text, expected_letters=None):
    """
    智能解析选项：
    1. 优先按 A. B. C. D. 标准格式解析
    2. 如果某些字母缺失，按换行补齐
    """
    if expected_letters is None:
        expected_letters = ['A', 'B', 'C', 'D']

    options = {}
    # 标准格式解析
    opt_pattern = r'([A-F])\.\s*(.*?)(?=\n[A-F]\.|$)'
    opt_matches = re.findall(opt_pattern, options_text, re.DOTALL)
    for letter, opt_text in opt_matches:
        opt_text = opt_text.strip()
        opt_text = re.sub(r'\n+', ' ', opt_text)
        options[letter] = opt_text

    # 如果标准解析结果不完整，用换行分割补齐
    found_letters = list(options.keys())
    missing_letters = [l for l in expected_letters if l not in found_letters]

    if missing_letters and len(found_letters) >= 1:
        # 找到第一个选项的位置，把前面的内容作为缺失的选项A
        # 或者用换行分割
        lines = options_text.strip().split('\n')

        # 尝试：按标准选项行分割，对没有字母前缀的行也作为选项
        # 重新构建：找到所有 "X." 开头的行位置
        opt_positions = []
        for i, line in enumerate(lines):
            m = re.match(r'^([A-F])\.\s*(.*)', line)
            if m:
                opt_positions.append((i, m.group(1)))

        if opt_positions:
            # 如果A缺失但BCD都有，A的内容在第一个选项行之前
            if 'A' in missing_letters and 'A' not in [p[1] for p in opt_positions]:
                # A的内容 = 题干后到第一个选项行前
                first_opt_line = opt_positions[0][0]
                a_text = '\n'.join(lines[:first_opt_line]).strip()
                a_text = re.sub(r'\n+', ' ', a_text)
                if a_text:
                    options['A'] = a_text

            # 如果中间字母缺失（如只有ACD），用下一选项前的内容补
            for idx, (line_num, letter) in enumerate(opt_positions):
                if letter in missing_letters:
                    continue
                # 检查下一个预期字母
                next_idx = expected_letters.index(letter) + 1
                if next_idx < len(expected_letters):
                    next_letter = expected_letters[next_idx]
                    if next_letter in missing_letters and next_letter not in options:
                        # 下一个选项行位置
                        if idx + 1 < len(opt_positions):
                            next_line = opt_positions[idx + 1][0]
                        else:
                            next_line = len(lines)
                        # 中间内容作为缺失选项
                        mid_text = '\n'.join(lines[line_num + 1:next_line]).strip()
                        mid_text = re.sub(r'\n+', ' ', mid_text)
                        if mid_text:
                            options[next_letter] = mid_text

    return options


def parse_question_content(content, lang):
    if lang == "en":
        answer_pattern = r'Correct Answer:\s*([A-Z]+)'
        section_pattern = r'Section:\s*(.+?)(?:\n|$)'
    else:
        answer_pattern = r'正确答案：\s*([A-Z]+)'
        section_pattern = r'部分：\s*(.+?)(?:\n|$)'

    answer_match = re.search(answer_pattern, content)
    answer = answer_match.group(1) if answer_match else ""

    section_match = re.search(section_pattern, content)
    section = section_match.group(1).strip() if section_match else ""

    # 解释
    if answer_match:
        after_answer = content[answer_match.end():]
        after_answer = re.sub(section_pattern, '', after_answer)
        after_answer = re.sub(
            r'解释/参考：|Explanation/Reference：|Explanation/Reference:',
            '', after_answer
        )
        after_answer = re.sub(r'^解释：', '', after_answer.strip())
        explanation = after_answer.strip()
    else:
        explanation = ""

    # 题干+选项
    if answer_match:
        before_answer = content[:answer_match.start()].strip()
    else:
        before_answer = content.strip()

    # 分离题干和选项
    option_a_match = re.search(r'\nA\.', before_answer)
    if option_a_match:
        question_text = before_answer[:option_a_match.start()].strip()
        options_text = before_answer[option_a_match.start():].strip()
    else:
        # A. 标记缺失，需要找其他选项标记
        option_b_match = re.search(r'\nB\.', before_answer)
        if option_b_match:
            # 题干在B之前，但A的内容也在B之前（和题干连在一起）
            question_text = before_answer[:option_b_match.start()].strip()
            options_text = before_answer[option_b_match.start():].strip()
        else:
            question_text = before_answer
            options_text = ""

    options = parse_options_smart(options_text)

    # 如果选项不足，把题干末尾的行作为选项A补入
    expected = ['A', 'B', 'C', 'D', 'E', 'F']
    found = sorted(options.keys())
    missing = [l for l in expected[:len(found) + 1] if l not in found] if found else []

    # 如果A缺失，且题干最后几行就是选项A的内容
    if 'A' in missing and not options.get('A'):
        q_lines = question_text.split('\n')
        # 选项A通常是题干后第一行（紧跟题干）
        # 找到题干实际结束的位置：最后一个问号或句号后的内容
        # 简单策略：如果选项B有，则题干到选项B前一行
        # 题干最后一个？或。之后的内容作为A
        m = re.search(r'[？?。]\s*$', question_text, re.MULTILINE)
        if m:
            a_text = question_text[m.end():].strip()
            if a_text:
                options['A'] = a_text
                question_text = question_text[:m.end()].strip()

    qtype = "multiple" if len(answer) > 1 else "single"

    return {
        "question": question_text,
        "options": options,
        "answer": answer,
        "section": section,
        "explanation": explanation,
        "type": qtype
    }


def main():
    print("📄 提取英文PDF...")
    en_text = extract_pdf_text(EN_PDF)
    print("📄 提取中文PDF...")
    cn_text = extract_pdf_text(CN_PDF)

    print("\n🔍 分割题目...")
    en_raw = split_questions(en_text, r'QUESTION \d+\s*\n')
    cn_raw = split_questions(cn_text, r'问题 \d+\s*\n')
    print(f"   英文: {len(en_raw)} 条, 中文: {len(cn_raw)} 条")

    print("\n🔍 解析题目内容...")
    en_parsed = [parse_question_content(c, "en") for c in en_raw]
    cn_parsed = [parse_question_content(c, "zh") for c in cn_raw]

    print("\n🔗 配对合并...")
    max_count = max(len(en_parsed), len(cn_parsed))
    merged = []
    mismatches = []

    for i in range(max_count):
        en = en_parsed[i] if i < len(en_parsed) else {}
        cn = cn_parsed[i] if i < len(cn_parsed) else {}

        en_answer = en.get("answer", "")
        cn_answer = cn.get("answer", "")
        if en_answer and cn_answer and en_answer != cn_answer:
            mismatches.append((i + 1, en_answer, cn_answer))

        all_letters = sorted(set(list(en.get("options", {}).keys()) +
                                list(cn.get("options", {}).keys())))
        options = {}
        for letter in all_letters:
            options[letter] = {
                "en": en.get("options", {}).get(letter, ""),
                "zh": cn.get("options", {}).get(letter, "")
            }

        item = {
            "id": i + 1,
            "type": en.get("type", cn.get("type", "single")),
            "answer": en_answer or cn_answer,
            "question": {
                "en": en.get("question", ""),
                "zh": cn.get("question", "")
            },
            "options": options,
            "section": {
                "en": en.get("section", ""),
                "zh": cn.get("section", "")
            },
            "explanation": {
                "en": en.get("explanation", ""),
                "zh": cn.get("explanation", "")
            }
        }
        merged.append(item)

    multi_count = sum(1 for q in merged if q["type"] == "multiple")
    missing_en_q = sum(1 for q in merged if not q["question"]["en"])
    missing_cn_q = sum(1 for q in merged if not q["question"]["zh"])
    missing_answer = sum(1 for q in merged if not q["answer"])
    missing_en_opt = sum(1 for q in merged
                         if any(not v["en"] for v in q["options"].values()))
    missing_cn_opt = sum(1 for q in merged
                         if any(not v["zh"] for v in q["options"].values()))

    print(f"\n📊 统计:")
    print(f"   总题数: {len(merged)}")
    print(f"   单选题: {len(merged) - multi_count}, 多选题: {multi_count}")
    print(f"   英文题干缺失: {missing_en_q}, 中文题干缺失: {missing_cn_q}")
    print(f"   答案缺失: {missing_answer}")
    print(f"   英文选项缺失: {missing_en_opt}, 中文选项缺失: {missing_cn_opt}")
    print(f"   答案不匹配: {len(mismatches)}")

    if missing_cn_opt:
        print(f"\n⚠ 中文选项仍缺失的题:")
        for q in merged:
            for letter, opt in q["options"].items():
                if not opt["zh"]:
                    print(f"   题{q['id']} 选项{letter}: en=\"{opt['en'][:60]}\"")

    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT, 'w', encoding='utf-8') as f:
        json.dump(merged, f, ensure_ascii=False, indent=2)
    size_kb = os.path.getsize(OUTPUT) / 1024
    print(f"\n✅ 已保存: {OUTPUT} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
