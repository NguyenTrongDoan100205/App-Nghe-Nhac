import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  SafeAreaView, StyleSheet, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PLAYLIST } from '../constants';
import { styles } from '../styles';
import { AppFooter } from '../components/AppFooter';

const AlbumDetailScreen = ({ selectedAlbum, setCurrentScreen, audio, toggleHeart, likedSongs, handleBack, dynamicPlaylist }: any) => {
  const { handlePlayTrack } = audio;

  // Xử lý chuyển sang màn hình phát nhạc khi chọn bài hát
  const navigateToPlayer = (trackId: string) => {
    const index = dynamicPlaylist.findIndex((t: any) => t.id === trackId);
    if (index !== -1) {
      handlePlayTrack(index, dynamicPlaylist);
      setCurrentScreen('player');
    }
  };

  // Lọc lấy bài hát của nghệ sĩ cùng tên với album (tối đa 5 bài)
  const albumTracks = dynamicPlaylist.filter((track: any) => track.artist === selectedAlbum?.artist).slice(0, 5);
  
  // Mặc định lấy 5 bài ngẫu nhiên đầu tiên nếu không có bài nào khớp để hiển thị UI
  const finalTracks = albumTracks.length > 0 ? albumTracks : dynamicPlaylist.slice(0, 5);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={localStyles.header}>
        <TouchableOpacity onPress={handleBack} style={localStyles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={localStyles.headerTitle}>Chi tiết Album</Text>
        <TouchableOpacity style={localStyles.backButton}>
          <Ionicons name="ellipsis-vertical" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Banner (Ảnh bìa & nút Play) */}
        <View style={localStyles.banner}>
          <Image
            source={{ uri: selectedAlbum?.artwork || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800' }}
            style={localStyles.bannerImage}
          />
          <Text style={localStyles.bannerTitle}>{selectedAlbum?.title}</Text>
          <Text style={localStyles.bannerSubTitle}>{selectedAlbum?.artist} • {finalTracks.length} tracks</Text>

          <TouchableOpacity style={localStyles.playBtn} onPress={() => navigateToPlayer(finalTracks[0]?.id)}>
            <Ionicons name="play" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Danh sách bài hát */}
        <View style={localStyles.tracksSection}>
          {finalTracks.map((item: any, index: number) => {
            const isLiked = likedSongs[item.id];

            return (
              <TouchableOpacity
                key={item.id}
                style={localStyles.trackRow}
                onPress={() => navigateToPlayer(item.id)}
              >
                <Text style={localStyles.trackIndex}>{(index + 1).toString().padStart(2, '0')}</Text>

                <View style={localStyles.trackInfo}>
                  <Text style={localStyles.trackTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={localStyles.trackArtist}>{item.artist}</Text>
                </View>

                <TouchableOpacity onPress={() => toggleHeart(item.id)} style={localStyles.actionBtn}>
                  <Ionicons name={isLiked ? "heart" : "heart-outline"} size={22} color={isLiked ? "#0CD2D1" : "#6E7480"} />
                </TouchableOpacity>
              </TouchableOpacity>
            )
          })}
        </View>

        <AppFooter />
      </ScrollView>
    </SafeAreaView>
  );
};

const localStyles = StyleSheet.create({
  header: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, backgroundColor: '#1A2130' },
  backButton: { padding: 5 },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  banner: { padding: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  bannerImage: { width: 220, height: 220, borderRadius: 20, marginBottom: 20, elevation: 10, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
  bannerTitle: { color: '#FFF', fontSize: 28, fontWeight: 'bold', textAlign: 'center' },
  bannerSubTitle: { color: '#A0A4AB', fontSize: 16, marginTop: 5, textAlign: 'center' },
  playBtn: { marginTop: 20, backgroundColor: '#0CD2D1', width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  tracksSection: { paddingHorizontal: 20 },
  trackRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 0.5, borderBottomColor: '#2A3140' },
  trackIndex: { color: '#A0A4AB', fontSize: 16, width: 30 },
  trackInfo: { flex: 1 },
  trackTitle: { color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  trackArtist: { color: '#A0A4AB', fontSize: 13 },
  actionBtn: { padding: 10 }
});

export default AlbumDetailScreen;
