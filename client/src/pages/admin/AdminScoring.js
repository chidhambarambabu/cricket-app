import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { matchesAPI, teamsAPI, scoringAPI } from '../../utils/api';

const QUICK_RUNS = [0, 1, 2, 3, 4, 6];
const EXTRAS = [
  { label: 'No Ball', value: 'no_ball' },
  { label: 'Wide', value: 'wide' },
  { label: 'Bye', value: 'bye' },
  { label: 'Leg Bye', value: 'leg_bye' },
];
const WICKET_TYPES = ['Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket', 'Retired'];

export default function AdminScoring() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [teams, setTeams] = useState([]);
  const [scoringState, setScoringState] = useState({ batting: [], bowler: null, lastBalls: [] });
  const [activeTeam, setActiveTeam] = useState(null);
  const [delivering, setDelivering] = useState(false);

  // Delivery form
  const [runs, setRuns] = useState(0);
  const [extraType, setExtraType] = useState('');
  const [isWicket, setIsWicket] = useState(false);
  const [wicketType, setWicketType] = useState('Bowled');

  // Set batsmen modal
  const [showSetBatsmen, setShowSetBatsmen] = useState(false);
  const [strikerSel, setStrikerSel] = useState('');
  const [nonStrikerSel, setNonStrikerSel] = useState('');

  // Set bowler modal
  const [showSetBowler, setShowSetBowler] = useState(false);
  const [bowlerSel, setBowlerSel] = useState('');

  const loadAll = useCallback(async () => {
    const [m, t, s] = await Promise.all([
      matchesAPI.getOne(id),
      teamsAPI.getByMatch(id),
      scoringAPI.getState(id),
    ]);
    setMatch(m.data.match);
    setTeams(t.data);
    setScoringState(s.data);
    if (!activeTeam && t.data.length > 0) setActiveTeam(t.data[0].id);
  }, [id]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const deliverBall = async () => {
    const { batting, bowler } = scoringState;
    const striker = batting.find(b => b.is_striker);
    if (!striker) return toast.error('Set striker first');
    if (!bowler) return toast.error('Set bowler first');
    if (!activeTeam) return toast.error('Select batting team');
    setDelivering(true);
    try {
      const res = await scoringAPI.deliver(id, {
        team_id: activeTeam, batsman_id: striker.player_id,
        bowler_id: bowler.player_id, runs, extra_type: extraType || null,
        is_wicket: isWicket, wicket_type: isWicket ? wicketType : null,
      });
      toast.success(res.data.commentary);
      setRuns(0); setExtraType(''); setIsWicket(false);
      loadAll();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed');
    } finally { setDelivering(false); }
  };

  const saveBatsmen = async () => {
    if (!strikerSel) return toast.error('Select striker');
    await scoringAPI.setBatsmen(id, { striker_id: strikerSel, non_striker_id: nonStrikerSel, team_id: activeTeam });
    toast.success('Batsmen set'); setShowSetBatsmen(false); loadAll();
  };

  const saveBowler = async () => {
    if (!bowlerSel) return toast.error('Select bowler');
    const bowlingTeam = teams.find(t => t.id !== activeTeam);
    await scoringAPI.setBowler(id, { bowler_id: bowlerSel, team_id: bowlingTeam?.id });
    toast.success('Bowler set'); setShowSetBowler(false); loadAll();
  };

  const handleSwap = async () => {
    await scoringAPI.swapBatsmen(id);
    toast.success('Batsmen swapped'); loadAll();
  };

  const handleRetireHurt = async (playerId) => {
    await scoringAPI.retireHurt(id, { player_id: playerId });
    toast.success('Marked retired hurt'); loadAll();
  };

  if (!match) return <div className="loading-center"><div className="spinner"></div></div>;

  const { batting, bowler, lastBalls } = scoringState;
  const striker = batting.find(b => b.is_striker);
  const nonStriker = batting.find(b => b.is_non_striker);
  const activeTeamObj = teams.find(t => t.id === activeTeam);
  const bowlingTeam = teams.find(t => t.id !== activeTeam);

  const getBallClass = (b) => {
    if (b.is_wicket) return 'ball-W';
    if (b.extra_type === 'no_ball') return 'ball-NB';
    if (b.extra_type === 'wide') return 'ball-WD';
    return `ball-${b.runs}`;
  };
  const getBallLabel = (b) => {
    if (b.is_wicket) return 'W';
    if (b.extra_type === 'no_ball') return 'NB';
    if (b.extra_type === 'wide') return 'WD';
    return b.runs;
  };

  // Get players for active batting team
  const battingTeamPlayers = (activeTeamObj?.players || []).filter(p => p.id);
  const bowlingTeamPlayers = (bowlingTeam?.players || []).filter(p => p.id);

  return (
    <div className="container page">
      <div className="flex items-center gap-3 mb-4">
        <Link to={`/admin/matches/${id}/setup`} className="btn btn-sm btn-secondary">← Setup</Link>
        <h2 style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 22 }}>Live Scoring</h2>
        <span className="badge badge-live" style={{ marginLeft: 4 }}>
          <span className="live-dot" style={{ display: 'inline-block', marginRight: 6 }}></span>Live
        </span>
        <Link to={`/match/${id}`} className="btn btn-sm btn-secondary" style={{ marginLeft: 'auto' }}>View Public</Link>
      </div>

      {/* Batting team selector */}
      {teams.length === 2 && (
        <div className="card mb-4" style={{ padding: '12px 16px' }}>
          <div className="flex items-center gap-3">
            <span className="form-label" style={{ margin: 0 }}>Currently Batting:</span>
            {teams.map(t => (
              <button key={t.id}
                className={`btn btn-sm ${activeTeam === t.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveTeam(t.id)}>{t.name}</button>
            ))}
          </div>
        </div>
      )}

      {/* Score display */}
      {activeTeamObj && (
        <div style={{ background: 'linear-gradient(135deg, #0d1f35, #0a0e1a)', border: '1px solid var(--border-accent)', borderRadius: 'var(--radius)', padding: 20, marginBottom: 20 }}>
          <div className="flex items-center justify-between">
            <div>
              <div style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 13, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{activeTeamObj.name}</div>
              <div className="score-big">{activeTeamObj.total_runs}/{activeTeamObj.total_wickets}</div>
              <div className="score-overs">({Number(activeTeamObj.total_overs_played).toFixed(1)} / {match.total_overs} ov)</div>
            </div>
            <div style={{ textAlign: 'right', fontSize: 13, color: 'var(--text-muted)' }}>
              {activeTeamObj.extras > 0 && <div>Extras: {activeTeamObj.extras}</div>}
              {activeTeamObj.no_balls > 0 && <div>No Balls: {activeTeamObj.no_balls}</div>}
              {activeTeamObj.byes > 0 && <div>Byes: {activeTeamObj.byes}</div>}
              {activeTeamObj.leg_byes > 0 && <div>Leg Byes: {activeTeamObj.leg_byes}</div>}
            </div>
          </div>
          {/* Last balls */}
          {lastBalls.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div className="form-label" style={{ marginBottom: 8 }}>Last Balls</div>
              <div className="ball-tracker">
                {[...lastBalls].reverse().slice(0, 12).map((b, i) => (
                  <div key={i} className={`ball ${getBallClass(b)}`}>{getBallLabel(b)}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid-2" style={{ gap: 16 }}>
        {/* Batsmen panel */}
        <div className="card">
          <div className="section-header">
            <h3 className="section-title">At Crease</h3>
            <div className="flex gap-2">
              <button className="btn btn-sm btn-secondary" onClick={() => setShowSetBatsmen(true)}>Set</button>
              <button className="btn btn-sm btn-secondary" onClick={handleSwap}>⇄ Swap</button>
            </div>
          </div>
          {!striker && !nonStriker && <p className="text-sm text-muted">No batsmen set</p>}
          {[striker, nonStriker].filter(Boolean).map(b => (
            <div key={b.player_id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="highlight" style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 16 }}>{b.player_name}</span>
                    {b.is_striker && <span className="striker-indicator">▶ Strike</span>}
                  </div>
                  <div style={{ fontFamily: 'Bebas Neue', fontSize: 22, color: 'var(--accent-green)', letterSpacing: '0.05em' }}>
                    {b.runs} <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>({b.balls}b)</span>
                    <span style={{ fontSize: 14, color: '#7986ff', marginLeft: 8 }}>{b.fours}×4</span>
                    <span style={{ fontSize: 14, color: 'var(--accent-yellow)', marginLeft: 6 }}>{b.sixes}×6</span>
                  </div>
                  <div className="text-xs text-muted">SR: {Number(b.strike_rate).toFixed(1)}</div>
                </div>
                <button className="btn btn-sm btn-danger" onClick={() => handleRetireHurt(b.player_id)}>Retire Hurt</button>
              </div>
            </div>
          ))}
        </div>

        {/* Bowler panel */}
        <div className="card">
          <div className="section-header">
            <h3 className="section-title">Bowling</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => setShowSetBowler(true)}>Set</button>
          </div>
          {!bowler ? <p className="text-sm text-muted">No bowler set</p> : (
            <div>
              <div style={{ fontFamily: 'Rajdhani', fontWeight: 700, fontSize: 18, marginBottom: 8 }}>{bowler.player_name}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, textAlign: 'center' }}>
                {[
                  { label: 'O', val: Number(bowler.overs).toFixed(1) },
                  { label: 'M', val: bowler.maidens },
                  { label: 'R', val: bowler.runs_given },
                  { label: 'W', val: bowler.wickets },
                  { label: 'ER', val: Number(bowler.economy).toFixed(2) },
                ].map(s => (
                  <div key={s.label}>
                    <div style={{ color: 'var(--accent-green)', fontFamily: 'Bebas Neue', fontSize: 22 }}>{s.val}</div>
                    <div className="text-xs text-muted">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scoring panel */}
      <div className="card mt-4">
        <h3 className="section-title mb-4">Record Delivery</h3>

        {/* Quick runs */}
        <div className="form-group mb-4">
          <label className="form-label">Runs</label>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            {QUICK_RUNS.map(r => (
              <button key={r} onClick={() => setRuns(r)}
                className={`btn ${runs === r ? 'btn-primary' : 'btn-secondary'}`}
                style={{ minWidth: 50, justifyContent: 'center', fontSize: 18, fontFamily: 'Bebas Neue' }}>
                {r}
              </button>
            ))}
            <input type="number" className="form-control" value={runs}
              onChange={e => setRuns(Math.max(0, parseInt(e.target.value) || 0))}
              min="0" max="7" style={{ width: 70 }} />
          </div>
        </div>

        {/* Extras */}
        <div className="form-group mb-4">
          <label className="form-label">Extra (optional)</label>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <button onClick={() => setExtraType('')}
              className={`btn btn-sm ${!extraType ? 'btn-primary' : 'btn-secondary'}`}>Normal</button>
            {EXTRAS.map(e => (
              <button key={e.value} onClick={() => setExtraType(e.value)}
                className={`btn btn-sm ${extraType === e.value ? 'btn-primary' : 'btn-secondary'}`}>
                {e.label}
              </button>
            ))}
          </div>
          {extraType && <p className="text-xs text-muted mt-1">Extra run added automatically. Ball not counted for {extraType === 'no_ball' || extraType === 'wide' ? 'bowler & batsman' : 'team score only'}.</p>}
        </div>

        {/* Wicket */}
        <div className="form-group mb-6">
          <label className="form-label">Wicket</label>
          <div className="flex items-center gap-3">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={isWicket} onChange={e => setIsWicket(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: 'var(--accent-red)' }} />
              <span className="form-label" style={{ margin: 0, color: isWicket ? 'var(--accent-red)' : 'var(--text-muted)' }}>WICKET!</span>
            </label>
            {isWicket && (
              <select className="form-control" value={wicketType} onChange={e => setWicketType(e.target.value)} style={{ maxWidth: 200 }}>
                {WICKET_TYPES.map(w => <option key={w}>{w}</option>)}
              </select>
            )}
          </div>
        </div>

        <button className="btn btn-primary w-full" style={{ justifyContent: 'center', padding: '14px', fontSize: 18, fontFamily: 'Bebas Neue', letterSpacing: '0.08em' }}
          onClick={deliverBall} disabled={delivering}>
          {delivering ? 'Recording...' : `⚡ Record Ball — ${runs} run${runs !== 1 ? 's' : ''}${extraType ? ` + ${extraType.replace('_', ' ')}` : ''}${isWicket ? ' + WICKET' : ''}`}
        </button>
      </div>

      {/* Set Batsmen Modal */}
      {showSetBatsmen && (
        <div className="modal-backdrop" onClick={() => setShowSetBatsmen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Set Batsmen</h3>
              <button className="modal-close" onClick={() => setShowSetBatsmen(false)}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Striker (On Strike)</label>
                <select className="form-control" value={strikerSel} onChange={e => setStrikerSel(e.target.value)}>
                  <option value="">Select striker...</option>
                  {battingTeamPlayers.map(p => <option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Non-Striker</label>
                <select className="form-control" value={nonStrikerSel} onChange={e => setNonStrikerSel(e.target.value)}>
                  <option value="">Select non-striker...</option>
                  {battingTeamPlayers.filter(p => p.id !== strikerSel).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={saveBatsmen}>Set Batsmen</button>
                <button className="btn btn-secondary" onClick={() => setShowSetBatsmen(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Set Bowler Modal */}
      {showSetBowler && (
        <div className="modal-backdrop" onClick={() => setShowSetBowler(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Set Bowler</h3>
              <button className="modal-close" onClick={() => setShowSetBowler(false)}>×</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Current Bowler ({bowlingTeam?.name})</label>
                <select className="form-control" value={bowlerSel} onChange={e => setBowlerSel(e.target.value)}>
                  <option value="">Select bowler...</option>
                  {bowlingTeamPlayers.map(p => <option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={saveBowler}>Set Bowler</button>
                <button className="btn btn-secondary" onClick={() => setShowSetBowler(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
