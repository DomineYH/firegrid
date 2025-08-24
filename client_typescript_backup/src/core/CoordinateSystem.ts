/**
 * 좌표 시스템 관리
 * 픽셀 좌표와 지리 좌표(위도/경도) 간 변환 담당
 */

import { Position } from './types';

export interface GeographicCoordinate {
    lat: number;  // 위도
    lng: number;  // 경도
}

export interface ICoordinateSystemConfig {
    center: GeographicCoordinate;
    mapWidthPixels: number;
    mapHeightPixels: number;
    gameWidthPixels: number;
    gameHeightPixels: number;
    zoomLevel: number;
}

/**
 * 좌표 변환 시스템
 * 픽셀 기반 게임 좌표와 지리적 좌표 간의 변환을 담당
 */
export class CoordinateSystem {
    private readonly config: ICoordinateSystemConfig;
    private readonly metersPerPixel: number;
    
    // 서울 중심부를 기본 중심점으로 설정
    private static readonly DEFAULT_CENTER: GeographicCoordinate = {
        lat: 37.5665,  // 서울 시청 위도
        lng: 126.9780  // 서울 시청 경도
    };
    
    // 위도 1도당 미터 (상수)
    private static readonly METERS_PER_DEGREE_LAT = 111320;
    
    constructor(config?: Partial<ICoordinateSystemConfig>) {
        this.config = {
            center: CoordinateSystem.DEFAULT_CENTER,
            mapWidthPixels: 1920,
            mapHeightPixels: 1080,
            gameWidthPixels: 1920,
            gameHeightPixels: 1080,
            zoomLevel: 15,
            ...config
        };
        
        // 줌 레벨에 따른 미터/픽셀 계산
        this.metersPerPixel = this.calculateMetersPerPixel();
    }
    
    /**
     * 줌 레벨에 따른 미터/픽셀 비율 계산
     */
    private calculateMetersPerPixel(): number {
        // Google Maps 줌 레벨 공식
        const equatorLength = 40075016.686; // 적도 둘레 (미터)
        
        return equatorLength * Math.cos(this.config.center.lat * Math.PI / 180) 
               / Math.pow(2, this.config.zoomLevel + 8);
    }
    
    /**
     * 경도 1도당 미터 계산 (위도에 따라 변함)
     */
    private getMetersPerDegreeLng(lat: number): number {
        return CoordinateSystem.METERS_PER_DEGREE_LAT * Math.cos(lat * Math.PI / 180);
    }
    
    /**
     * 픽셀 좌표를 지리 좌표로 변환
     */
    pixelToGeo(pixelPos: Position): GeographicCoordinate {
        // 중심점으로부터의 픽셀 오프셋
        const offsetX = pixelPos[0] - this.config.gameWidthPixels / 2;
        const offsetY = this.config.gameHeightPixels / 2 - pixelPos[1]; // Y축 반전
        
        // 미터 단위로 변환
        const offsetMetersX = offsetX * this.metersPerPixel;
        const offsetMetersY = offsetY * this.metersPerPixel;
        
        // 지리 좌표로 변환
        const lat = this.config.center.lat + 
                   (offsetMetersY / CoordinateSystem.METERS_PER_DEGREE_LAT);
        const lng = this.config.center.lng + 
                   (offsetMetersX / this.getMetersPerDegreeLng(this.config.center.lat));
        
        return { lat, lng };
    }
    
    /**
     * 지리 좌표를 픽셀 좌표로 변환
     */
    geoToPixel(geoCoord: GeographicCoordinate): Position {
        // 중심점으로부터의 지리적 오프셋
        const latOffset = geoCoord.lat - this.config.center.lat;
        const lngOffset = geoCoord.lng - this.config.center.lng;
        
        // 미터 단위로 변환
        const offsetMetersY = latOffset * CoordinateSystem.METERS_PER_DEGREE_LAT;
        const offsetMetersX = lngOffset * this.getMetersPerDegreeLng(this.config.center.lat);
        
        // 픽셀 단위로 변환
        const offsetX = offsetMetersX / this.metersPerPixel;
        const offsetY = offsetMetersY / this.metersPerPixel;
        
        // 화면 좌표로 변환 (Y축 반전)
        const pixelX = this.config.gameWidthPixels / 2 + offsetX;
        const pixelY = this.config.gameHeightPixels / 2 - offsetY;
        
        return [pixelX, pixelY];
    }
    
    /**
     * 두 지리 좌표 간의 거리 계산 (미터)
     */
    getDistanceMeters(coord1: GeographicCoordinate, coord2: GeographicCoordinate): number {
        const R = 6371000; // 지구 반지름 (미터)
        const φ1 = coord1.lat * Math.PI / 180;
        const φ2 = coord2.lat * Math.PI / 180;
        const Δφ = (coord2.lat - coord1.lat) * Math.PI / 180;
        const Δλ = (coord2.lng - coord1.lng) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }
    
    /**
     * 픽셀 거리를 미터로 변환
     */
    pixelToMeters(pixels: number): number {
        return pixels * this.metersPerPixel;
    }
    
    /**
     * 미터를 픽셀로 변환
     */
    metersToPixels(meters: number): number {
        return meters / this.metersPerPixel;
    }
    
    /**
     * 중심점 변경
     */
    setCenter(center: GeographicCoordinate): void {
        (this.config as any).center = center;
    }
    
    /**
     * 줌 레벨 변경
     */
    setZoomLevel(zoomLevel: number): void {
        (this.config as any).zoomLevel = zoomLevel;
        (this as any).metersPerPixel = this.calculateMetersPerPixel();
    }
    
    /**
     * 현재 설정 반환
     */
    getConfig(): ICoordinateSystemConfig {
        return { ...this.config };
    }
    
    /**
     * 화면 범위의 지리적 경계 계산
     */
    getVisibleBounds(): {
        northeast: GeographicCoordinate;
        southwest: GeographicCoordinate;
    } {
        const northeast = this.pixelToGeo([this.config.gameWidthPixels, 0]);
        const southwest = this.pixelToGeo([0, this.config.gameHeightPixels]);
        
        return { northeast, southwest };
    }
}