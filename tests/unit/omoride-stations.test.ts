import { describe, expect, it } from 'vitest'
import { STATION_SOCKETS, parseCursor, parseHours, parseStation, stationPage } from '../../server/omoride/stations'

const ok = { name: ' SPLU  PLN\nMalang ', lat: -7.96662012, lng: 112.63263212, sockets: ['type2', 'plug', 'x'], fee: 'paid', hours: '24/7', note: 'koin', motorcycle: true }

describe('parseStation', () => {
    it('merapikan isian', () => {
        expect(parseStation(ok)).toEqual({
            name: 'SPLU PLN Malang', lat: -7.96662, lng: 112.632632, sockets: 'plug,type2', fee: 'paid', hours: '24/7', note: 'koin', motorcycle: true,
        })
        expect(parseStation({ ...ok, fee: 'apa', sockets: 'plug', motorcycle: false, note: 5 })).toMatchObject({ fee: '', sockets: '', motorcycle: false, note: '' })
    })
    it('menerima semua colokan AC dan DC', () => {
        expect(parseStation({ ...ok, sockets: [...STATION_SOCKETS].reverse() })).toMatchObject({ sockets: STATION_SOCKETS.join(',') })
    })
    it('menolak nama, lokasi, dan jam yang salah', () => {
        for (const bad of [null, {}, { ...ok, name: 'ab' }, { ...ok, lat: '1' }, { ...ok, lat: NaN }, { ...ok, lng: 181 }, { ...ok, lat: 0, lng: 0 }, { ...ok, hours: 'pagi' }]) {
            expect(typeof parseStation(bad)).toBe('string')
        }
    })
})

describe('parseHours', () => {
    it('hanya 24/7 atau rentang yang sah', () => {
        expect(parseHours(undefined)).toBe('')
        expect(parseHours('08:00-22:00')).toBe('08:00-22:00')
        expect(parseHours('00:00-24:00')).toBe('00:00-24:00')
        for (const bad of ['22:00-08:00', '08:60-10:00', '08:00-25:00', '8-10']) expect(parseHours(bad)).toBeNull()
    })
})

describe('sinkron', () => {
    const row = (id: string, status: string, updatedMs: number) => ({ id, status, updatedMs, name: id, lat: 1, lng: 2, sockets: 'plug', motorcycle: 1, userId: 'rahasia' })
    it('memisahkan yang disetujui dari yang dihapus, tanpa identitas penanda', () => {
        const p = stationPage([row('a', 'approved', 5), row('b', 'removed', 6), row('c', 'rejected', 7)], { since: 1, after: '' }, 3)
        expect(p.stations.map((s) => s.id)).toEqual(['a'])
        expect(p.removed).toEqual(['b', 'c'])
        expect(p.cursor).toEqual({ since: 7, after: 'c' })
        expect(p.more).toBe(true)
        expect(JSON.stringify(p)).not.toContain('rahasia')
    })
    it('halaman kosong mempertahankan penanda', () => {
        expect(stationPage([], { since: 9, after: 'z' })).toEqual({ stations: [], removed: [], cursor: { since: 9, after: 'z' }, more: false })
    })
    it('membaca penanda dari query', () => {
        expect(parseCursor({})).toEqual({ since: 0, after: '' })
        expect(parseCursor({ since: '12', after: 'ab-1' })).toEqual({ since: 12, after: 'ab-1' })
        expect(parseCursor({ since: '-3', after: "x' or" })).toEqual({ since: 0, after: '' })
    })
})
