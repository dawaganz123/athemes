import React, { useState, useEffect } from 'react';
import Spinner from '@/components/elements/Spinner';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { ServerContext } from '@/state/server';
import http from '@/api/http';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash, faSyncAlt } from '@fortawesome/free-solid-svg-icons';

// Daftar file log yang dideteksi otomatis
const POSSIBLE_LOGS = [
    'server_log.txt',   // Khusus SA:MP
    'logs/latest.log',  // Khusus Minecraft
    'output.log',       // Node.js / Python bot
    'console.log'       // Log umum lainnya
];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [detectedFile, setDetectedFile] = useState('');
    const [error, setError] = useState('');
    const [clearing, setClearing] = useState(false);

    const detectAndFetchLog = async () => {
        if (!uuid) return;
        setLoading(true);
        setError('');

        for (const filePath of POSSIBLE_LOGS) {
            try {
                const response = await http.get(`/api/client/servers/${uuid}/files/contents?file=${encodeURIComponent(filePath)}`);
                setContent(response.data);
                setDetectedFile(filePath);
                setLoading(false);
                return;
            } catch (err) {
                continue;
            }
        }

        setError('Tidak ada file log yang cocok/ditemukan untuk server ini.');
        setLoading(false);
    };

    useEffect(() => {
        detectAndFetchLog();
    }, [uuid]);

    // Fungsi untuk mengosongkan/clear file log
    const handleClearLog = async () => {
        if (!uuid || !detectedFile) return;
        if (!confirm(`Yakin ingin membersihkan isi file ${detectedFile}?`)) return;

        setClearing(true);
        try {
            await http.post(`/api/client/servers/${uuid}/files/write?file=${encodeURIComponent(detectedFile)}`, '', {
                headers: { 'Content-Type': 'text/plain' }
            });
            setContent('');
        } catch (err) {
            console.error(err);
            alert('Gagal membersihkan log.');
        } finally {
            setClearing(false);
        }
    };

    return (
        <ServerContentBlock title="Server Log">
            {/* Bagian Atas: Info file di kiri, Tombol Refresh & Clear di kanan */}
            <div className="flex items-center justify-between mb-2">
                <div className="text-xs text-neutral-400">
                    {detectedFile ? (
                        <>Auto-detected log: <span className="text-primary-400 font-mono">{detectedFile}</span></>
                    ) : (
                        'Mencari file log...'
                    )}
                </div>

                {detectedFile && (
                    <div className="flex items-center gap-2">
                        {/* Tombol Refresh */}
                        <button
                            onClick={detectAndFetchLog}
                            disabled={loading || clearing}
                            className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium rounded transition-colors flex items-center gap-1.5 disabled:opacity-50"
                        >
                            <FontAwesomeIcon icon={faSyncAlt} className={loading ? 'animate-spin' : ''} />
                            Refresh
                        </button>

                        {/* Tombol Clear Log */}
                        <button
                            onClick={handleClearLog}
                            disabled={clearing || loading}
                            className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded transition-colors flex items-center gap-1.5 disabled:opacity-50"
                        >
                            <FontAwesomeIcon icon={faTrash} />
                            {clearing ? 'Clearing...' : 'Clear Log'}
                        </button>
                    </div>
                )}
            </div>

            {/* Kotak Tampilan Log */}
            <div className="bg-neutral-950 rounded-lg p-4 relative min-h-[450px] max-h-[600px] overflow-auto">
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-neutral-900/50">
                        <Spinner size="large" />
                    </div>
                )}
                {error && <p className="text-red-400 text-sm">{error}</p>}
                {!loading && !error && (
                    <pre className="text-xs text-neutral-200 font-mono whitespace-pre-wrap">
                        {content || 'File log kosong.'}
                    </pre>
                )}
            </div>
        </ServerContentBlock>
    );
};