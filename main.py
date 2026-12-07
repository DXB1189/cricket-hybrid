import os
import io
import datetime
import openpyxl
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from flask import Flask, request, jsonify, send_file, send_from_directory
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns

app = Flask(__name__, static_folder='.', static_url_path='')

EXCEL_FILE = "players.xlsx"

# ===== 1. EXCEL WORKBOOK INITIALIZER =====
def get_workbook():
    if os.path.exists(EXCEL_FILE):
        wb = openpyxl.load_workbook(EXCEL_FILE)
        print("Purani file mil gayi:", EXCEL_FILE)
    else:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Players"
        ws.append(["Name", "Runs", "Avg", "SR", "Wickets", "Fours", "Sixes", "Matches", "Team", "Source"])
        wb.save(EXCEL_FILE)
        print("New File ready:", EXCEL_FILE)
    return wb

# ===== 2. SAVE PLAYER TO EXCEL =====
def save_player(name, runs=0, avg=0, sr=0, wickets=0, fours=0, sixes=0, matches=0, team="My Team", source="Manual"):
    wb = get_workbook()
    ws = wb.active
    
    # Check if player already exists, if so update or skip
    for row in ws.iter_rows(min_row=2):
        if row[0].value and str(row[0].value).lower() == name.lower():
            print("Player pehle se hai, updating:", name)
            row[1].value = runs
            row[2].value = avg
            row[3].value = sr
            row[4].value = wickets
            row[5].value = fours
            row[6].value = sixes
            row[7].value = matches
            row[8].value = team
            row[9].value = source
            wb.save(EXCEL_FILE)
            return True

    ws.append([name, runs, avg, sr, wickets, fours, sixes, matches, team, source])
    wb.save(EXCEL_FILE)
    print("Saved successfully:", name)
    return True

# ===== 3. FLASK ROUTES =====
@app.route('/')
def index():
    return send_from_directory('.', 'home.html')

@app.route('/api/save-player', methods=['POST'])
def api_save_player():
    try:
        d = request.get_json(force=True) or {}
        save_player(
            d.get('name', 'Unknown'),
            d.get('runs', 0), d.get('avg', 0), d.get('sr', 0),
            d.get('wickets', 0), d.get('fours', 0), d.get('sixes', 0),
            d.get('matches', 0), team="My Team", source=d.get('source', 'Hybrid')
        )
        return jsonify({"status": "success", "message": "Saved to players.xlsx"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 400

@app.route('/player-chart.png')
def player_chart():
    wb_chart = get_workbook()
    ws = wb_chart.active
    rows = [r for r in ws.iter_rows(min_row=2, values_only=True) if r and r[0]]
    
    fig = plt.figure(figsize=(5.5, 3.2), facecolor='#0A0A2E')
    ax = fig.add_subplot(111)
    ax.set_facecolor('#1A1A4A')
    
    if not rows:
        ax.text(0.5, 0.5, "Abhi Excel me koi player nahi hai\nPehle Player Add karo!",
                ha='center', va='center', fontsize=10, color='#22D3EE')
        ax.axis('off')
    else:
        valid_rows = [r for r in rows if r[1] is not None]
        top_rows = sorted(valid_rows, key=lambda x: float(x[1]), reverse=True)[:6]
        
        names = [str(r[0]) for r in top_rows]
        runs = [float(r[1]) for r in top_rows]
        
        colors = sns.color_palette("cool", len(names))
        ax.barh(names[::-1], runs[::-1], color=colors)
        ax.set_title("Top Players - Runs Analytics", fontsize=11, fontweight='bold', color='#22D3EE')
        ax.tick_params(colors='white', labelsize=9)
        
        for spine in ['top', 'right']: 
            ax.spines[spine].set_visible(False)
        for spine in ['bottom', 'left']: 
            ax.spines[spine].set_color('#22D3EE')

    plt.tight_layout()
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=130, facecolor=fig.get_facecolor())
    plt.close(fig)
    buf.seek(0)
    return send_file(buf, mimetype='image/png')

@app.route('/download-players')
def download_players():
    wb_src = get_workbook()
    ws_src = wb_src.active
    rows = list(ws_src.iter_rows(min_row=2, values_only=True))

    wb = Workbook()
    ws = wb.active
    ws.title = "Players"
    
    # Title Row Styling
    ws.merge_cells('A1:J1')
    ws['A1'] = "🏏 Cricket Hybrid - Player Analytics Report"
    ws['A1'].font = Font(bold=True, size=14, color="FFFFFF")
    ws['A1'].fill = PatternFill("solid", fgColor="1A1A4A")
    ws['A1'].alignment = Alignment(horizontal='center', vertical='center')
    ws.row_dimensions[1].height = 30

    headers = ["Name", "Runs", "Avg", "SR", "Wickets", "Fours", "Sixes", "Matches", "Team", "Source"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=2, column=col, value=h)
        cell.font = Font(bold=True, color="000000")
        cell.fill = PatternFill("solid", fgColor="22D3EE")
        cell.alignment = Alignment(horizontal='center')

    for r_idx, r in enumerate(rows, 3):
        for c_idx, val in enumerate(r[:10], 1):
            cell = ws.cell(row=r_idx, column=c_idx, value=val)
            cell.alignment = Alignment(horizontal='center' if c_idx != 1 else 'left')
            if r_idx % 2 == 0:
                cell.fill = PatternFill("solid", fgColor="E0F7FA")

    for col in ['A','B','C','D','E','F','G','H','I','J']:
        ws.column_dimensions[col].width = 15
    ws.column_dimensions['A'].width = 22

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return send_file(
        buf,
        as_attachment=True,
        download_name="players.xlsx",
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)